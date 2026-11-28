import { NextResponse } from "next/server";
import { readCatalog, writeCatalog } from "@/lib/catalogStore";
import { sweepProductImages } from "@/lib/imageStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await readCatalog();
  return NextResponse.json(catalog);
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !Array.isArray((body as { categories?: unknown }).categories) || !Array.isArray((body as { products?: unknown }).products)) {
    return NextResponse.json({ error: "Katalog okunamadı." }, { status: 400 });
  }
  const result = await writeCatalog(body);
  const keep = new Set<string>();
  for (const product of result.catalog.products) {
    for (const image of product.images) keep.add(image);
  }
  for (const category of result.catalog.categories) {
    if (category.image) keep.add(category.image);
  }
  await sweepProductImages(keep);
  return NextResponse.json(result);
}
