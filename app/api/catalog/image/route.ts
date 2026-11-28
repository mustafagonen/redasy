import { NextResponse } from "next/server";
import { ImageUploadError, readImageFile, storeImage } from "@/lib/imageStore";

export const dynamic = "force-dynamic";

function fail(error: unknown) {
  if (error instanceof ImageUploadError) return NextResponse.json({ error: error.message }, { status: error.status });
  return NextResponse.json({ error: "Görsel kaydedilemedi. Yükleme sunucuda tamamlanamadı." }, { status: 500 });
}

export async function POST(request: Request) {
  try {
    const form = await request.formData().catch(() => null);
    if (!form) return NextResponse.json({ error: "Görsel isteği okunamadı. Dosya 5 MB sınırını aşıyor olabilir." }, { status: 400 });
    const file = form.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Görsel seçilemedi." }, { status: 400 });
    const image = await readImageFile(file);
    const name = `urun-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${image.ext}`;
    const src = await storeImage("products", name, image.bytes, image.contentType);
    return NextResponse.json({ image: src });
  } catch (error) {
    return fail(error);
  }
}
