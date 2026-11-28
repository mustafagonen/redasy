export const imageLimit = 5 * 1024 * 1024;

const allowed = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

export function imageSizeLabel(size: number) {
  const mb = size / (1024 * 1024);
  if (mb >= 0.1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(size / 1024))} KB`;
}

function fileLabel(file: { name?: string }) {
  const name = file.name?.trim();
  return name || "Seçilen dosya";
}

export function clientImageProblem(file: { name?: string; type?: string; size: number }) {
  const label = fileLabel(file);
  if (!file.size) return `${label} boş. Başka bir görsel seç.`;
  if (file.size > imageLimit) return `${label} ${imageSizeLabel(file.size)}. En fazla 5 MB yüklenebilir.`;
  const type = (file.type || "").toLowerCase();
  if (type === "image/heic" || type === "image/heif" || /\.hei[cf]$/i.test(file.name || "")) {
    return `${label} HEIC formatında. JPG, PNG veya WebP olarak kaydedip tekrar yükle.`;
  }
  if (type && !allowed.has(type)) {
    return `${label} bu formatta yüklenemez (${type}). Yalnızca JPG, PNG veya WebP.`;
  }
  return null;
}

export function uploadFailureText(status: number, payload: { error?: unknown } | null) {
  if (typeof payload?.error === "string" && payload.error.trim()) return payload.error.trim();
  if (status === 413) return "Görsel 5 MB sınırından büyük olduğu için sunucu kabul etmedi.";
  if (status === 408 || status === 504) return "Yükleme zaman aşımına uğradı. Daha küçük bir görsel dene.";
  return "Görsel yüklenemedi. Sunucu bir açıklama döndürmedi.";
}
