import { NextResponse } from "next/server";
import { isHeroPanelId } from "@/lib/heroBand";
import { readHeroBand, writeHeroBand } from "@/lib/heroBandStore";
import { deleteUnusedHomeImage } from "@/lib/homeImage";
import { ImageUploadError, readImageFile, removeStoredImage, storeImage } from "@/lib/imageStore";

export const dynamic = "force-dynamic";

function fail(error: unknown) {
  if (error instanceof ImageUploadError) return NextResponse.json({ error: error.message }, { status: error.status });
  return NextResponse.json({ error: "Görsel kaydedilemedi. Yükleme sunucuda tamamlanamadı." }, { status: 500 });
}

export async function POST(request: Request) {
  let stored = "";
  try {
    const form = await request.formData().catch(() => null);
    if (!form) return NextResponse.json({ error: "Görsel isteği okunamadı. Dosya 5 MB sınırını aşıyor olabilir." }, { status: 400 });
    const id = String(form.get("id") ?? "");
    const file = form.get("file");
    if (!isHeroPanelId(id)) return NextResponse.json({ error: "Hangi görselin değişeceği belli değil." }, { status: 400 });
    if (!(file instanceof File)) return NextResponse.json({ error: "Görsel seçilemedi." }, { status: 400 });
    const image = await readImageFile(file);
    const name = `${id}-${Date.now()}.${image.ext}`;
    stored = await storeImage("home", name, image.bytes, image.contentType);
    const panels = await readHeroBand();
    const previous = panels.find((panel) => panel.id === id)?.image;
    const next = panels.map((panel) => (panel.id === id ? { ...panel, image: stored } : panel));
    const result = await writeHeroBand(next);
    const saved = result.panels.find((panel) => panel.id === id)?.image;
    if (result.firebase !== "ok" || saved !== stored) {
      await removeStoredImage(stored);
      const reason = result.firebase === "denied" ? "Kayıt yazmayı reddetti." : "Kayıt tamamlanamadı.";
      return NextResponse.json({ error: `Görsel depoya geçti ama panele bağlanamadı. ${reason}` }, { status: 500 });
    }
    const keep = result.panels.map((panel) => panel.image);
    if (previous && previous !== stored && !keep.includes(previous)) {
      if (previous.startsWith("/media/")) await removeStoredImage(previous);
      else await deleteUnusedHomeImage(previous, keep);
    }
    return NextResponse.json({ image: stored, firebase: result.firebase });
  } catch (error) {
    if (stored) await removeStoredImage(stored);
    return fail(error);
  }
}
