import { VersionWatch } from "@/components/dashboard/VersionWatch";
import { readVersions, type VersionStatus } from "@/lib/versions";

export const dynamic = "force-dynamic";

const labels: Record<VersionStatus, string> = {
  live: "Yayında",
  deploying: "Dağıtılıyor",
  ready: "Önceki dağıtım",
  error: "Hata",
  none: "Dağıtılmadı",
};

const tones: Record<VersionStatus, string> = {
  live: "bg-[#eef6ef] text-[#1d5a32]",
  deploying: "bg-[#fbf4e8] text-[#7a5414]",
  ready: "bg-[#ececee] text-ink",
  error: "bg-[#fdecec] text-brand",
  none: "bg-[#f6f6f6] text-muted",
};

function when(value: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" }).format(new Date(value));
}

export default async function VersionsPage() {
  const history = await readVersions();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white/90 backdrop-blur">
        <div className="px-5 py-4 sm:px-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8d8d8d]">Site</p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">Sürümler</h1>
        </div>
      </header>
      <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
        <p className="text-sm leading-6 text-muted">Her commit bir sürümdür. Yayındaki sürüm ve süren bir dağıtım varsa bu listede görünür.</p>
        {history.active ? (
          <section className="mt-5 rounded-2xl bg-[#fbf4e8] px-5 py-4 text-[#7a5414]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em]">Aktif dağıtım</p>
            <p className="mt-2 font-display text-lg font-bold text-ink">{history.active.title}</p>
            <p className="mt-1 text-sm">
              {history.active.stateLabel}
              {history.active.sha ? ` · ${history.active.sha}` : ""} · {history.active.branch} · {when(history.active.date)}
            </p>
          </section>
        ) : null}
        {history.commitError ? <p className="mt-5 rounded-xl bg-[#fdecec] px-4 py-3 text-sm text-brand">{history.commitError}</p> : null}
        {history.deployError ? <p className="mt-5 rounded-xl bg-[#fbf4e8] px-4 py-3 text-sm text-[#7a5414]">{history.deployError}</p> : null}
        <ol className="mt-5 space-y-3">
          {history.versions.map((item) => (
            <li key={item.sha} className="rounded-2xl bg-white px-5 py-4 shadow-[0_10px_30px_rgba(26,26,26,0.04)]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8d8d8d]">v{item.number}</p>
                  <a href={item.url} className="mt-1 block font-display text-lg font-bold leading-snug text-ink hover:text-brand">
                    {item.title}
                  </a>
                  <p className="mt-1 text-sm text-muted">
                    {item.sha} · {item.author} · {when(item.date)}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tones[item.status]}`}>{labels[item.status]}</span>
              </div>
              {item.error ? <p className="mt-3 text-sm leading-6 text-brand">{item.error}</p> : null}
            </li>
          ))}
        </ol>
      </div>
      {history.active ? <VersionWatch /> : null}
    </div>
  );
}
