/**
 * TATARI icon system generator — v3 "Solar Orbit".
 *
 * Source of truth is the code-first SVG mark (src/components/brand/logo.tsx,
 * mirrored below in bold/full variants) plus the vector wordmark from
 * scripts/brand-wordmark.json. This script renders every raster asset the
 * platform ecosystem needs, so the repo can be reviewed as text while still
 * shipping real binaries:
 *
 *   public/favicon.ico              16 + 32 + 48 px ICO
 *   public/apple-touch-icon.png     180×180, solid bg, safe padding
 *   public/icons/icon-192.png       PWA any
 *   public/icons/icon-512.png       PWA any
 *   public/icons/maskable-512.png   PWA maskable (mark inside 80% safe zone)
 *   public/icons/mstile-144.png     Windows tile
 *   public/splash/*.png             iOS/PWA startup screens (mark + wordmark)
 *
 * Rerun with: npm run icons:generate
 * (Binaries are committed — the script documents how they were made and
 * lets a future editor regenerate them.)
 */
import sharp from "sharp";
import pngToIco from "png-to-ico";
import { readFile } from "node:fs/promises";
import { mkdir, writeFile } from "node:fs/promises";

const WM = JSON.parse(await readFile("scripts/brand-wordmark.json", "utf8"));

const IVORY = "#F4F1EA";
const OBSIDIAN = "#101114"; // brand tile (brief §4)
const GOLD = "#D9A321"; // Imperial Gold
const GREEN = "#087A49"; // Ethiopian Green
const RED = "#C23F27"; // tibeb red

// Tibeb base — green/gold/red ticks under the stem.
const ticks = () =>
  `<rect x="26.3" y="51" width="3.2" height="2.6" fill="${GREEN}"/>` +
  `<rect x="30.4" y="51" width="3.2" height="2.6" fill="${GOLD}"/>` +
  `<rect x="34.5" y="51" width="3.2" height="2.6" fill="${RED}"/>`;

// Simplified, bolder small-size variant (rays + orbit dropped: they vanish
// below 48 px). The sun sitting on the horizon beam keeps the silhouette
// unmistakably Tatari. Used for favicon.ico, apple-touch-icon, mstile.
const bold = (markColor, sunColor) =>
  `<path d="M25.5 20.5A6.5 6.5 0 0 1 38.5 20.5Z" fill="${sunColor}"/>` +
  `<path d="M11 20.5H53V24.6L50.6 27H13.4L11 24.6Z" fill="${markColor}"/>` +
  `<rect x="28.5" y="27" width="7" height="22" fill="${markColor}"/>` +
  ticks();

// Full-detail mark (rays + orbital ring + node + ticks) for PWA / maskable
// icons — mirrors src/components/brand/logo.tsx "Solar Orbit".
const full = (markColor, sunColor) => {
  const ray = (angle) =>
    `<rect x="30.5" y="7.4" width="3" height="3.8" fill="${sunColor}"${angle ? ` transform="rotate(${angle} 32 20.5)"` : ""}/>`;
  return (
    `<g transform="rotate(-14 32 38)"><ellipse cx="32" cy="38" rx="14" ry="4.8" fill="none" stroke="${sunColor}" stroke-width="1.5" stroke-opacity="0.45"/></g>` +
    ray(0) + ray(-34) + ray(34) + ray(-68) + ray(68) +
    `<path d="M25.5 20.5A6.5 6.5 0 0 1 38.5 20.5Z" fill="${sunColor}"/>` +
    `<path d="M11 20.5H53V24.6L50.6 27H13.4L11 24.6Z" fill="${markColor}"/>` +
    `<rect x="28.5" y="27" width="7" height="22" fill="${markColor}"/>` +
    ticks() +
    `<g transform="rotate(-14 32 38)"><path d="M18 38A14 4.8 0 0 0 46 38" fill="none" stroke="${sunColor}" stroke-width="1.5" stroke-opacity="0.95"/></g>` +
    `<path d="M41.95 37.3L43.85 39.2L41.95 41.1L40.05 39.2Z" fill="${sunColor}"/>`
  );
};

const wrap = (inner, opts = {}) => {
  const { tile = OBSIDIAN, rx = 14, scale = 0.82 } = opts;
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
  icoSizes.push(await png(wrap(bold(IVORY, GOLD)), s));
}
const ico = await pngToIco(icoSizes);
await writeFile("public/favicon.ico", ico);

// apple-touch-icon — solid background, no transparency, safe padding
await writeFile(
  "public/apple-touch-icon.png",
  await png(wrap(bold(IVORY, GOLD), { tile: OBSIDIAN, rx: 0, scale: 0.74 }), 180),
);

// PWA icons — full Solar Orbit mark with rays + orbit on rounded tile
await writeFile("public/icons/icon-192.png", await png(wrap(full(IVORY, GOLD)), 192));
await writeFile("public/icons/icon-512.png", await png(wrap(full(IVORY, GOLD)), 512));

// maskable — mark must survive circular crop: inner 80% safe zone
await writeFile(
  "public/icons/maskable-512.png",
  await png(wrap(full(IVORY, GOLD), { tile: OBSIDIAN, rx: 0, scale: 0.6 }), 512),
);

// Windows tile
await writeFile(
  "public/icons/mstile-144.png",
  await png(wrap(bold(IVORY, GOLD), { tile: OBSIDIAN, rx: 0, scale: 0.74 }), 144),
);

// ---- iOS / PWA splash screens — mark + TATARI wordmark + ታታሪ ----
// The wordmark is real vector lettering (scripts/brand-wordmark.json), so
// the splash matches the app lockup exactly. Android renders its own
// wordmark from the manifest; iOS uses these pre-rendered startup images
// keyed by device size.
const LAT_H = 36; // rendered cap height of TATARI
const AM_H = 24; // rendered height of ታታሪ
const latScale = LAT_H / WM.latin.h;
const amScale = AM_H / WM.amharic.h;
const latW = WM.latin.w * latScale;
const amW = WM.amharic.w * amScale;

async function splash(w, h, file) {
  const markSize = 220;
  const markTop = Math.round(h / 2 - 268);
  const latTop = markTop + markSize + 38;
  const amTop = latTop + LAT_H + 16;
  const stripeY = amTop + AM_H + 56;
  const stripe = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <rect width="100%" height="100%" fill="${OBSIDIAN}"/>
    <svg x="${Math.round(w / 2 - markSize / 2)}" y="${markTop}" width="${markSize}" height="${markSize}" viewBox="0 0 64 64">${full(IVORY, GOLD)}</svg>
    <g transform="translate(${Math.round(w / 2 - latW / 2)},${latTop}) scale(${latScale})"><path d="${WM.latin.d}" fill="${IVORY}"/></g>
    <g transform="translate(${Math.round(w / 2 - amW / 2)},${amTop}) scale(${amScale})"><path d="${WM.amharic.d}" fill="${GOLD}"/></g>
    <rect x="${w / 2 - 132}" y="${stripeY}" width="120" height="6" rx="3" fill="${GREEN}"/>
    <rect x="${w / 2 - 12}" y="${stripeY}" width="24" height="6" rx="3" fill="${GOLD}"/>
    <rect x="${w / 2 + 12}" y="${stripeY}" width="120" height="6" rx="3" fill="${RED}"/>
  </svg>`;
  await sharp(Buffer.from(stripe)).png().toFile(file);
}
await splash(1290, 2796, "public/splash/iphone-1290x2796.png");
await splash(1170, 2532, "public/splash/iphone-1170x2532.png");
await splash(2048, 2732, "public/splash/ipad-2048x2732.png");

console.log("✓ icon set generated (favicon.ico, apple-touch-icon, 192/512, maskable, mstile, splashes)");
