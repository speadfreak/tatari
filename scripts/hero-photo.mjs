import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * Builds the licensed hero photo pack (Wikimedia Commons, CC BY-SA 4.0):
 *  - landscape AVIF/WebP at 1920w and 1080w
 *  - portrait (9:16, phones) AVIF/WebP at 828w
 *  - a tiny blur placeholder (data URI) for the LCP background
 * Source: File:People working at the construction site, Addis Abeba,
 * Ethiopia 07.jpg — photographer Iwad22.
 */

const SRC = "/tmp/hero/hero-original.jpg";
const OUT = path.resolve("public/hero");
mkdirSync(OUT, { recursive: true });

const AVIF = { quality: 52, effort: 6, chromaSubsampling: "4:2:0" };
const WEBP = { quality: 76, effort: 5 };

async function emit(name, img, w, h) {
  const resized = img.resize({ width: w, height: h, fit: "cover", position: "attention" });
  const a = path.join(OUT, `${name}.avif`);
  const p = path.join(OUT, `${name}.webp`);
  const ia = await resized.clone().avif(AVIF).toFile(a);
  const iw = await resized.clone().webp(WEBP).toFile(p);
  console.log(`${name}: avif ${Math.round(ia.size / 1024)}KB  webp ${Math.round(iw.size / 1024)}KB  (${w}x${h})`);
  return { a, p, size: [w, h] };
}

// The original is 3456x4608 (portrait). The phone crop uses the FULL height
// (2592x4608 is exactly 9:16), keeping worker + timber + sun flare.
const meta = await sharp(SRC).metadata();
console.log(`source: ${meta.width}x${meta.height}`);

// Portrait band: full height, horizontal band centered so the worker sits
// on the left third and the timber stack + flare stay in frame.
const portraitLeft = 0;
const portraitWidth = Math.round(meta.height * 9 / 16); // 2592
const portraitRegion = { left: portraitLeft, top: 0, width: portraitWidth, height: meta.height };

// Landscape band: 16:9 from the middle-lower area where the worker is,
// keeping the warm flare edge at the top-right.
const landHeight = Math.round(meta.width * 9 / 16); // 1944
const landTop = Math.round(meta.height * 0.34); // starts just above the worker's head
const landRegion = { left: 0, top: landTop, width: meta.width, height: Math.min(landHeight, meta.height - landTop) };

const landImg = sharp(SRC).extract(landRegion);
const portImg = sharp(SRC).extract(portraitRegion);

await emit("hero-1920", landImg, 1920, 1080);
await emit("hero-1080", landImg, 1080, 608);
await emit("hero-portrait-828", portImg, 828, 1472);

// Blur placeholder — 32px-wide landscape webp, base64 data URI.
const blurBuf = await sharp(SRC)
  .extract(landRegion)
  .resize({ width: 32, fit: "cover" })
  .blur(1.2)
  .webp({ quality: 34 })
  .toBuffer();
const blurDataUri = `data:image/webp;base64,${blurBuf.toString("base64")}`;
writeFileSync("/tmp/hero/blur.txt", blurDataUri);
console.log(`blur: ${blurBuf.length} bytes, data uri ${blurDataUri.length} chars`);

// Preview of the two crops for visual verification (small JPGs).
await sharp(SRC).extract(landRegion).resize({ width: 960 }).jpeg({ quality: 70 }).toFile("/tmp/hero/preview-land.jpg");
await sharp(SRC).extract(portraitRegion).resize({ width: 540 }).jpeg({ quality: 70 }).toFile("/tmp/hero/preview-port.jpg");
console.log("previews written");
