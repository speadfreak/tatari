/**
 * TATARI icon system generator.
 *
 * Source of truth is the code-first SVG mark (public/brand/tatari-mark.svg,
 * simplified bold variant below for tiny sizes). This script renders every
 * raster asset the platform ecosystem needs, so the repo can be reviewed
 * as text while still shipping real binaries:
 *
 *   public/favicon.ico              16 + 32 + 48 px ICO
 *   public/apple-touch-icon.png     180×180, solid bg, safe padding
 *   public/icons/icon-192.png       PWA any
 *   public/icons/icon-512.png       PWA any
 *   public/icons/maskable-512.png   PWA maskable (mark inside 80% safe zone)
 *   public/icons/mstile-144.png     Windows tile
 *
 * Rerun with: npm run icons:generate
 * (Binaries are committed — the script documents how they were made and
 * lets a future editor regenerate them.)
 */
import sharp from "sharp";
import pngToIco from "png-to-ico";
import { mkdir, writeFile } from "node:fs/promises";

const INK = "#F4F1EA", GOLD = "#E8A317", GREEN = "#1E9E5A", RED = "#D64A2F", CHAR = "#0B0D0C";

// Foundation stripe — green/gold/red under the base (replaces the v1 dots).
const stripe = (y, x1, x2, h) => {
  const w = x2 - x1;
  const goldW = w * 0.34;
  const sideW = (w - goldW) / 2;
  const goldX = x1 + sideW;
  const redX = goldX + goldW;
  return (
    `<rect x="${x1}" y="${y}" width="${sideW}" height="${h}" fill="${GREEN}"/>` +
    `<rect x="${goldX}" y="${y}" width="${goldW}" height="${h}" fill="${GOLD}"/>` +
    `<rect x="${redX}" y="${y}" width="${sideW}" height="${h}" fill="${RED}"/>`
  );
};

// Simplified, bolder small-size variant of the "Girder Sunrise" mark
// (chamfered beam, base flange, stepped sun — rays dropped: they vanish
// below 48 px). Used for favicon.ico, apple-touch-icon, mstile, splash.
const bold = (mark, sun) =>
  `<path d="M21 21V17H25A7 7 0 0 1 39 17H43V21Z" fill="${sun}"/>` +
  `<rect x="27" y="21" width="10" height="29" fill="${mark}"/>` +
  `<path d="M11 21H53L57 25V28L53 32H11L7 28V25Z" fill="${mark}"/>` +
  `<path d="M20 50H44L47 53V54L44 57H20L17 54V53Z" fill="${mark}"/>` +
  stripe(61, 10, 54, 3);

// Full-detail mark (rays + stripe) for PWA / maskable icons — mirrors
// src/components/brand/logo.tsx Concept 4 "Girder Sunrise".
const full = (mark, sun) => {
  const ray = (angle) =>
    `<rect x="30.5" y="4.6" width="3" height="4" fill="${sun}" transform="rotate(${angle} 32 18)"/>`;
  return (
    ray(-60) + ray(-30) + ray(0) + ray(30) + ray(60) +
    `<path d="M22 22V18H25A7 7 0 0 1 39 18H42V22Z" fill="${sun}"/>` +
    `<rect x="27" y="24" width="10" height="25" fill="${mark}"/>` +
    `<path d="M10 22H54L57 25V31H10L7 28V25Z" fill="${mark}"/>` +
    `<path d="M21.5 49H42.5L45 51.5V53.5L42.5 56H21.5L19 53.5V51.5Z" fill="${mark}"/>` +
    stripe(59, 10, 54, 2)
  );
};

const wrap = (inner, opts = {}) => {
  const { tile = CHAR, rx = 14, scale = 0.82 } = opts;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  ${tile ? `<rect width="64" height="64" rx="${rx}" fill="${tile}"/>` : ""}
  <g transform="translate(32,32.5) scale(${scale}) translate(-32,-32)">${inner}</g>
</svg>`;
};

const png = (svg, size) =>
  sharp(Buffer.from(svg), { density: 72 * (1024 / 64) })
    .resize(size, size)
    .png()
    .toBuffer();

await mkdir("public/icons", { recursive: true });

// favicon.ico — simplified bold mark on tile, 16/32/48
const icoSizes = [];
for (const s of [16, 32, 48]) {
  icoSizes.push(await png(wrap(bold(INK, GOLD)), s));
}
const ico = await pngToIco(icoSizes);
await writeFile("public/favicon.ico", ico);

// apple-touch-icon — solid background, no transparency, safe padding
await writeFile(
  "public/apple-touch-icon.png",
  await png(wrap(bold(INK, GOLD), { tile: CHAR, rx: 0, scale: 0.74 }), 180),
);

// PWA icons — full girder mark with rays on rounded tile
await writeFile("public/icons/icon-192.png", await png(wrap(full(INK, GOLD)), 192));
await writeFile("public/icons/icon-512.png", await png(wrap(full(INK, GOLD)), 512));

// maskable — mark must survive circular crop: inner 80% safe zone
await writeFile(
  "public/icons/maskable-512.png",
  await png(wrap(full(INK, GOLD), { tile: CHAR, rx: 0, scale: 0.6 }), 512),
);

// Windows tile
await writeFile(
  "public/icons/mstile-144.png",
  await png(wrap(bold(INK, GOLD), { tile: CHAR, rx: 0, scale: 0.74 }), 144),
);

// ---- iOS / PWA splash screens (mark centered on charcoal, tibeb line) ----
// Wordmark is rendered by the OS on Android (manifest); iOS uses these
 // pre-rendered startup images keyed by device size.
async function splash(w, h, file) {
  const mark = await png(wrap(bold(INK, GOLD), { tile: CHAR, rx: 0, scale: 0.82 }), 240);
  const stripe = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <rect width="100%" height="100%" fill="${CHAR}"/>
    <rect x="${w / 2 - 140}" y="${h / 2 + 170}" width="120" height="6" rx="3" fill="${GOLD}"/>
    <rect x="${w / 2 - 12}" y="${h / 2 + 170}" width="24" height="6" rx="3" fill="${GREEN}"/>
    <rect x="${w / 2 + 20}" y="${h / 2 + 170}" width="120" height="6" rx="3" fill="${RED}"/>
  </svg>`;
  await sharp(Buffer.from(stripe))
    .composite([{ input: mark, left: Math.round(w / 2 - 120), top: Math.round(h / 2 - 190) }])
    .png()
    .toFile(file);
}
await splash(1290, 2796, "public/splash/iphone-1290x2796.png");
await splash(1170, 2532, "public/splash/iphone-1170x2532.png");
await splash(2048, 2732, "public/splash/ipad-2048x2732.png");

console.log("✓ icon set generated (favicon.ico, apple-touch-icon, 192/512, maskable, mstile, splashes)");
