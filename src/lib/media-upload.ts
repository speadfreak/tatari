import sharp from "sharp";

/** The pipeline image type (sharp's builder). */
type SharpImage = ReturnType<typeof sharp>;

/**
 * Hero media upload pipeline — turns one device image into the same
 * responsive pack the bundled licensed photo uses:
 *   - landscape AVIF + WebP at 1920x1080 and 1080x608
 *   - phone crop AVIF + WebP at 828x1472 (9:16)
 *   - a ~32px WebP blur placeholder as a data URI (instant LCP paint)
 *
 * Pure functions only — no database, no request objects — so the whole
 * pipeline is unit-testable. Composition mirrors scripts/hero-photo.mjs.
 */

export const MEDIA_UPLOAD_MAX_BYTES = 4 * 1024 * 1024; // Vercel body cap is ~4.5MB
export const MEDIA_UPLOAD_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/tiff",
] as const;

const AVIF_OPTS = { quality: 52, effort: 6, chromaSubsampling: "4:2:0" } as const;
const WEBP_OPTS = { quality: 76, effort: 5 } as const;

export type MediaVariantName = "landscape-1920" | "landscape-1080" | "portrait-828";

export type ProcessedVariant = {
  variant: MediaVariantName;
  format: "avif" | "webp";
  contentType: string;
  width: number;
  height: number;
  bytes: Buffer;
  size: number;
};

export type ProcessedPack = {
  width: number;
  height: number;
  blur: string;
  variants: ProcessedVariant[];
};

export function validateUpload(mime: string, size: number): string | null {
  if (!(MEDIA_UPLOAD_MIME as readonly string[]).includes(mime)) {
    return `Unsupported file type "${mime}" — use JPEG, PNG, WebP, AVIF, GIF or TIFF.`;
  }
  if (!Number.isFinite(size) || size <= 0) return "Empty file.";
  if (size > MEDIA_UPLOAD_MAX_BYTES) {
    return `Image is ${(size / 1024 / 1024).toFixed(1)}MB — the limit is 4MB. Export it a bit smaller and try again.`;
  }
  return null;
}

/** Landscape band geometry — same framing as the bundled pack. */
function landscapeRegion(width: number, height: number) {
  if (height > width * 1.2) {
    // Portrait original: take a 16:9 band starting just above the salient
    // subject (matches the bundled pack framing heuristic).
    const bandHeight = Math.min(Math.round((width * 9) / 16), height);
    const top = Math.min(Math.round(height * 0.34), height - bandHeight);
    return { left: 0, top, width, height: bandHeight };
  }
  return { left: 0, top: 0, width, height };
}

/** Phone crop geometry — full-height 9:16 band for portrait originals. */
function portraitRegion(width: number, height: number) {
  if (height > width * 1.2) {
    const bandWidth = Math.round((height * 9) / 16);
    return { left: Math.max(0, Math.min(0, width - bandWidth)), top: 0, width: Math.min(bandWidth, width), height };
  }
  // Landscape original: a 9:16 crop centred on the salient region.
  const bandWidth = Math.round((height * 9) / 16);
  return { left: Math.max(0, Math.round((width - bandWidth) / 2)), top: 0, width: Math.min(bandWidth, width), height };
}

async function emit(
  img: SharpImage,
  variant: MediaVariantName,
  width: number,
  height: number,
): Promise<ProcessedVariant[]> {
  const resized = img.resize({ width, height, fit: "cover", position: "attention" });
  const [avifBuf, webpBuf] = await Promise.all([
    resized.clone().avif(AVIF_OPTS).toBuffer({ resolveWithObject: true }),
    resized.clone().webp(WEBP_OPTS).toBuffer({ resolveWithObject: true }),
  ]);
  return [
    { variant, format: "avif", contentType: "image/avif", width: avifBuf.info.width, height: avifBuf.info.height, bytes: avifBuf.data, size: avifBuf.data.length },
    { variant, format: "webp", contentType: "image/webp", width: webpBuf.info.width, height: webpBuf.info.height, bytes: webpBuf.data, size: webpBuf.data.length },
  ];
}

export function mediaUrl(packId: string, variant: string, format: string): string {
  return `/api/media/${packId}/${variant}-${format}`;
}

/** Full pack URLs for the hero_media PlatformSetting JSON. */
export function packUrls(packId: string) {
  return {
    url: mediaUrl(packId, "landscape-1080", "webp"),
    avif: `${mediaUrl(packId, "landscape-1920", "avif")} 1920w, ${mediaUrl(packId, "landscape-1080", "avif")} 1080w`,
    webp: `${mediaUrl(packId, "landscape-1920", "webp")} 1920w, ${mediaUrl(packId, "landscape-1080", "webp")} 1080w`,
    portraitAvif: `${mediaUrl(packId, "portrait-828", "avif")} 828w`,
    portraitWebp: `${mediaUrl(packId, "portrait-828", "webp")} 828w`,
    portraitUrl: mediaUrl(packId, "portrait-828", "webp"),
  };
}

export async function processHeroImage(input: Buffer): Promise<ProcessedPack> {
  const meta = await sharp(input).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  if (!width || !height) throw new Error("Could not read image dimensions.");

  const landRegion = landscapeRegion(width, height);
  const portRegion = portraitRegion(width, height);
  const landImg = sharp(input).extract(landRegion);
  const portImg = sharp(input).extract(portRegion);

  const [land1920, land1080, port828] = await Promise.all([
    emit(landImg, "landscape-1920", 1920, 1080),
    emit(landImg, "landscape-1080", 1080, 608),
    emit(portImg, "portrait-828", 828, 1472),
  ]);

  const blurBuf = await sharp(input)
    .extract(landRegion)
    .resize({ width: 32, fit: "cover" })
    .blur(1.2)
    .webp({ quality: 34 })
    .toBuffer();

  return {
    width,
    height,
    blur: `data:image/webp;base64,${blurBuf.toString("base64")}`,
    variants: [...land1920, ...land1080, ...port828],
  };
}
