import { mkdir, readdir, unlink, writeFile } from "fs/promises";
import path from "path";
import { getStore } from "@netlify/blobs";
import { imageLimit, imageSizeLabel } from "@/lib/imageRules";

const storeName = "redasy-images";

export class ImageUploadError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "ImageUploadError";
    this.status = status;
  }
}

type Folder = "products" | "home";

const kinds = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
} as const;

function labelOf(file: File) {
  return file.name.trim() || "Seçilen dosya";
}

function sniff(bytes: Uint8Array): { ext: keyof typeof kinds; contentType: string } | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", contentType: kinds.jpg };
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { ext: "png", contentType: kinds.png };
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: "webp", contentType: kinds.webp };
  }
  return null;
}

function isHeic(bytes: Uint8Array) {
  if (bytes.length < 12) return false;
  const brand = String.fromCharCode(...bytes.slice(8, 12)).toLowerCase();
  return brand === "heic" || brand === "heif" || brand === "mif1" || brand === "msf1";
}

export async function readImageFile(file: File) {
  const label = labelOf(file);
  if (!file.size) throw new ImageUploadError(`${label} boş. Başka bir görsel seç.`);
  if (file.size > imageLimit) throw new ImageUploadError(`${label} ${imageSizeLabel(file.size)}. En fazla 5 MB yüklenebilir.`);
  const type = file.type.toLowerCase();
  if (type === "image/heic" || type === "image/heif" || /\.hei[cf]$/i.test(file.name)) {
    throw new ImageUploadError(`${label} HEIC formatında. JPG, PNG veya WebP olarak kaydedip tekrar yükle.`);
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind) {
    if (isHeic(bytes)) throw new ImageUploadError(`${label} HEIC formatında. JPG, PNG veya WebP olarak kaydedip tekrar yükle.`);
    throw new ImageUploadError(`${label} JPG, PNG veya WebP değil. Dosyanın içi bu üç formattan biri olmalı.`);
  }
  return { bytes, ...kind };
}

function useBlobs() {
  return process.env.NETLIFY === "true";
}

function readOnly(error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
  return code === "EROFS" || code === "EPERM" || code === "EACCES";
}

function localDir(folder: Folder) {
  return folder === "products"
    ? path.join(process.cwd(), "public", "images", "products")
    : path.join(process.cwd(), "public", "images", "home", "panels");
}

function localSrc(folder: Folder, name: string) {
  return folder === "products" ? `/images/products/${name}` : `/images/home/panels/${name}`;
}

function mediaSrc(folder: Folder, name: string) {
  return `/media/${folder}/${name}`;
}

function asArrayBuffer(bytes: Uint8Array) {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

async function writeBlob(folder: Folder, name: string, bytes: Uint8Array, contentType: string) {
  try {
    const store = getStore(storeName);
    await store.set(`${folder}/${name}`, asArrayBuffer(bytes), { metadata: { contentType } });
  } catch {
    throw new ImageUploadError("Görsel kalıcı depoya yazılamadı. Yükleme sunucuda tamamlanamadı.", 500);
  }
}

async function writeDisk(folder: Folder, name: string, bytes: Uint8Array) {
  const dir = localDir(folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), bytes);
}

export async function storeImage(folder: Folder, name: string, bytes: Uint8Array, contentType: string) {
  if (!/^[a-zA-Z0-9._-]+$/.test(name)) throw new ImageUploadError("Görsel adı geçersiz.", 400);
  if (useBlobs()) {
    await writeBlob(folder, name, bytes, contentType);
    return mediaSrc(folder, name);
  }
  try {
    await writeDisk(folder, name, bytes);
    return localSrc(folder, name);
  } catch (error) {
    if (!readOnly(error)) throw new ImageUploadError("Görsel diske yazılamadı.", 500);
    await writeBlob(folder, name, bytes, contentType);
    return mediaSrc(folder, name);
  }
}

export async function removeStoredImage(src: string | undefined) {
  if (!src) return;
  const clean = src.split("?")[0];
  const media = clean.match(/^\/media\/(products|home)\/([a-zA-Z0-9._-]+)$/);
  if (media) {
    try {
      await getStore(storeName).delete(`${media[1]}/${media[2]}`);
    } catch {
      return;
    }
    return;
  }
  const local = clean.match(/^\/images\/(products|home\/panels)\/([a-zA-Z0-9._-]+)$/);
  if (!local) return;
  const folder = local[1] === "products" ? "products" : path.join("home", "panels");
  await unlink(path.join(process.cwd(), "public", "images", folder, local[2])).catch(() => undefined);
}

export async function sweepProductImages(keep: Set<string>) {
  const dir = path.join(process.cwd(), "public", "images", "products");
  const files = await readdir(dir).catch(() => [] as string[]);
  await Promise.all(
    files.map(async (name) => {
      if (!/^[a-zA-Z0-9._-]+$/.test(name)) return;
      const src = `/images/products/${name}`;
      if (keep.has(src)) return;
      await unlink(path.join(dir, name)).catch(() => undefined);
    }),
  );
  if (!useBlobs()) return;
  try {
    const store = getStore(storeName);
    const listed = await store.list({ prefix: "products/" });
    await Promise.all(
      listed.blobs.map(async (blob) => {
        const src = `/media/${blob.key}`;
        if (keep.has(src)) return;
        await store.delete(blob.key);
      }),
    );
  } catch {
    return;
  }
}

export async function readStoredImage(folder: string, name: string) {
  if ((folder !== "products" && folder !== "home") || !/^[a-zA-Z0-9._-]+$/.test(name)) return null;
  try {
    const store = getStore(storeName);
    const data = await store.get(`${folder}/${name}`, { type: "arrayBuffer" });
    if (!data) return null;
    const meta = await store.getMetadata(`${folder}/${name}`);
    const fromMeta = meta && typeof meta.metadata?.contentType === "string" ? meta.metadata.contentType : "";
    const ext = name.split(".").pop()?.toLowerCase() ?? "";
    const contentType = fromMeta || kinds[ext as keyof typeof kinds] || "application/octet-stream";
    return { data, contentType };
  } catch {
    return null;
  }
}
