import { NextResponse } from "next/server";
import { prisma, safeDb } from "@/lib/db";

/**
 * GET /api/media/[packId]/[file] — serve an uploaded hero pack variant,
 * e.g. /api/media/mabc123/landscape-1920-avif.
 *
 * The file segment is "<variant>-<format>" (avif | webp). Pack IDs are
 * unguessable cuids and the bytes are immutable once uploaded, so the
 * response is cached forever at the edge. Public read is intentional —
 * this IS the public hero image.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ packId: string; file: string }> },
) {
  const { packId, file } = await params;

  const decodedPack = decodeURIComponent(packId ?? "");
  const decodedFile = decodeURIComponent(file ?? "");
  // Strict shape — no traversal, no funny business: variant-format only.
  const match = /^(landscape-1920|landscape-1080|portrait-828)-(avif|webp)$/.exec(decodedFile);
  if (!decodedPack || !match) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }
  const [, variant, format] = match;

  const row = await safeDb(() =>
    prisma.mediaVariant.findFirst({
      where: { packId: decodedPack, kind: "hero", variant, format },
      select: { bytes: true, contentType: true, width: true, height: true },
    }),
  );
  if (!row) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const body = new Uint8Array(row.bytes);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": row.contentType,
      "Content-Length": String(body.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "Cache-Tag": `media-pack-${decodedPack}`,
      "X-Content-Type-Options": "nosniff",
      ETag: `"${decodedPack}-${variant}-${format}"`,
    },
  });
}
