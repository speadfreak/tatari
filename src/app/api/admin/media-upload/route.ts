import { NextResponse, type NextRequest } from "next/server";
import { prisma, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { clientIp, dbRateLimit } from "@/lib/rate-limit";
import {
  MEDIA_UPLOAD_MAX_BYTES,
  packUrls,
  processHeroImage,
  validateUpload,
} from "@/lib/media-upload";

export const runtime = "nodejs";

/**
 * POST /api/admin/media-upload — Super Admin hero background upload.
 *
 * Accepts ONE image from the admin's device (multipart field "file"),
 * runs the same pipeline as the bundled licensed pack (AVIF/WebP at
 * 1920/1080, a 9:16 phone crop, a blur placeholder) and stores the
 * variant bytes in Postgres. Returns the pack descriptor the admin then
 * applies with credit + license (honesty fields stay required — the
 * upload alone never changes the live hero).
 *
 * Guards: admin.settings permission, per-IP rate limit, 4MB cap, MIME
 * allowlist, sharp re-decode (a renamed non-image is rejected as
 * DECODE_FAILED, never served).
 */
export async function POST(req: NextRequest) {
  if (!isDbConfigured()) {
    return NextResponse.json({ error: "DB_UNCONFIGURED" }, { status: 503 });
  }
  const user = await getSessionUser();
  if (!user || !can(user.role, "admin.settings")) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const ip = clientIp(req.headers);
  const limited = await dbRateLimit(`media-upload:${ip}`, 10, 10 * 60_000);
  if (!limited.ok) {
    return NextResponse.json(
      { error: "RATE_LIMITED", retryAfterSec: limited.retryAfterSec },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } },
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "INVALID_FORM" }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "NO_FILE" }, { status: 400 });
  }

  const mimeError = validateUpload(file.type || "application/octet-stream", file.size);
  if (mimeError) {
    return NextResponse.json({ error: "INVALID_FILE", message: mimeError }, { status: 400 });
  }
  if (file.size > MEDIA_UPLOAD_MAX_BYTES) {
    return NextResponse.json({ error: "TOO_LARGE" }, { status: 413 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let pack;
  try {
    pack = await processHeroImage(buffer);
  } catch {
    return NextResponse.json(
      { error: "DECODE_FAILED", message: "That file could not be decoded as an image." },
      { status: 400 },
    );
  }

  const packId = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const sourceName = (file.name || "upload").slice(0, 200);

  try {
    await prisma.mediaVariant.createMany({
      data: pack.variants.map((v) => ({
        packId,
        kind: "hero",
        variant: v.variant,
        format: v.format,
        contentType: v.contentType,
        width: v.width,
        height: v.height,
        bytes: new Uint8Array(v.bytes),
        size: v.size,
        sourceName,
        uploadedById: user.id,
      })),
    });
  } catch {
    return NextResponse.json({ error: "STORE_FAILED" }, { status: 500 });
  }

  await audit({
    action: "CREATE",
    entity: "MediaVariant",
    entityId: packId,
    actorId: user.id,
    after: {
      sourceName,
      variants: pack.variants.length,
      bytes: pack.variants.reduce((a, v) => a + v.size, 0),
    },
  });

  return NextResponse.json({
    ok: true,
    packId,
    sourceName,
    width: pack.width,
    height: pack.height,
    blur: pack.blur,
    variants: pack.variants.map((v) => ({
      variant: v.variant,
      format: v.format,
      width: v.width,
      height: v.height,
      size: v.size,
    })),
    media: packUrls(packId),
  });
}
