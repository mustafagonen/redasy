const repo = "mustafagonen/redasy";
const site = "redasy.netlify.app";

const activeStates = new Set(["new", "pending", "enqueued", "building", "uploading", "processing", "preparing"]);

type GithubCommit = {
  sha: string;
  html_url: string;
  commit: { message: string; author: { name: string; date: string } | null };
};

type NetlifyDeploy = {
  id: string;
  state: string;
  commit_ref: string | null;
  title: string | null;
  error_message: string | null;
  created_at: string;
  context: string;
  branch: string;
};

export type VersionStatus = "live" | "deploying" | "ready" | "error" | "none";

export type VersionRow = {
  number: number;
  sha: string;
  url: string;
  title: string;
  author: string;
  date: string;
  status: VersionStatus;
  error: string;
};

export type ActiveDeploy = {
  title: string;
  sha: string;
  state: string;
  stateLabel: string;
  branch: string;
  date: string;
};

export type VersionHistory = {
  versions: VersionRow[];
  active: ActiveDeploy | null;
  liveSha: string;
  commitError: string;
  deployError: string;
};

async function readJson<T>(url: string, headers?: Record<string, string>): Promise<T> {
  const response = await fetch(url, { cache: "no-store", headers });
  if (!response.ok) throw new Error(String(response.status));
  return response.json() as Promise<T>;
}

function firstLine(value: string | null | undefined) {
  const line = (value || "").split("\n").map((item) => item.trim()).find(Boolean);
  return line || "Başlıksız sürüm";
}

function stateLabel(state: string) {
  if (state === "building") return "Derleniyor";
  if (state === "uploading") return "Yükleniyor";
  if (state === "processing" || state === "preparing") return "Hazırlanıyor";
  if (state === "enqueued" || state === "pending" || state === "new") return "Sırada";
  return "Dağıtılıyor";
}

function statusFor(sha: string, deploys: NetlifyDeploy[], publishedSha: string): { status: VersionStatus; error: string } {
  const own = deploys.filter((item) => item.commit_ref === sha);
  if (sha === publishedSha) return { status: "live", error: "" };
  if (own.some((item) => activeStates.has(item.state))) return { status: "deploying", error: "" };
  if (own.some((item) => item.state === "ready")) return { status: "ready", error: "" };
  const failed = own.find((item) => item.state === "error" && item.error_message?.trim());
  if (own.some((item) => item.state === "error")) {
    const message = failed?.error_message?.trim();
    return { status: "error", error: message ? firstLine(message).slice(0, 180) : "" };
  }
  return { status: "none", error: "" };
}

export async function readVersions(): Promise<VersionHistory> {
  let commits: GithubCommit[] = [];
  let commitError = "";
  let deploys: NetlifyDeploy[] = [];
  let publishedSha = "";
  let deployError = "";

  try {
    for (let page = 1; page <= 5; page += 1) {
      const batch = await readJson<GithubCommit[]>(`https://api.github.com/repos/${repo}/commits?per_page=100&page=${page}`, {
        Accept: "application/vnd.github+json",
        "User-Agent": "redasy-dashboard",
      });
      commits.push(...batch);
      if (batch.length < 100) break;
    }
  } catch {
    commitError = "Commit geçmişi alınamadı.";
  }

  try {
    const [list, siteInfo] = await Promise.all([
      readJson<NetlifyDeploy[]>(`https://api.netlify.com/api/v1/sites/${site}/deploys?per_page=50`),
      readJson<{ published_deploy?: { commit_ref?: string } }>(`https://api.netlify.com/api/v1/sites/${site}`),
    ]);
    deploys = Array.isArray(list) ? list : [];
    publishedSha = siteInfo.published_deploy?.commit_ref || "";
  } catch {
    deployError = "Dağıtım durumu alınamadı.";
  }

  const versions = commits.map((item, index) => {
    const result = statusFor(item.sha, deploys, publishedSha);
    return {
      number: commits.length - index,
      sha: item.sha.slice(0, 7),
      url: item.html_url,
      title: firstLine(item.commit.message),
      author: item.commit.author?.name || "Bilinmiyor",
      date: item.commit.author?.date || "",
      status: result.status,
      error: result.error,
    };
  });

  const running = deploys.find((item) => activeStates.has(item.state));
  const active = running
    ? {
        title: firstLine(running.title),
        sha: (running.commit_ref || "").slice(0, 7),
        state: running.state,
        stateLabel: stateLabel(running.state),
        branch: running.branch || "main",
        date: running.created_at,
      }
    : null;

  return { versions, active, liveSha: publishedSha.slice(0, 7), commitError, deployError };
}
