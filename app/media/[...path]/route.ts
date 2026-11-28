import { NextResponse } from "next/server";
import { readStoredImage } from "@/lib/imageStore";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (path.length !== 2) return new NextResponse(null, { status: 404 });
  const stored = await readStoredImage(path[0], path[1]);
  if (!stored) return new NextResponse(null, { status: 404 });
  return new NextResponse(stored.data, {
    headers: {
      "Content-Type": stored.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
