/**
 * Brand comparison sheet renderer — v2 girder refinement (2026-12).
 *
 * Renders the OLD mark (v1 Rising Beam) and the three refined girder
 * options (4 Girder Sunrise / 5 Crested Girder / 6 Twin Flange) side by
 * side at 512 / 64 / 32 / 16 px on dark and light backgrounds, into two
 * PNG sheets. Pure original geometry on the 64-unit grid, mirroring
 * src/components/brand/logo.tsx exactly.
 *
 * Run: node scripts/preview-marks.mjs
 */
import { writeFile, mkdir, copyFile } from "node:fs/promises";
import sharp from "sharp";

const GOLD = "#E8A317", GREEN = "#1E9E5A", RED = "#D64A2F";

/* ---------------- mark builders (64-unit grid) ---------------- */

const ray = (y, h, w, angle, cy, fill) =>
  `<rect x="${32 - w / 2}" y="${y}" width="${w}" height="${h}" fill="${fill}" transform="rotate(${angle} 32 ${cy})"/>`;

const rays = (y, h, w, cy, fill) =>
  [-60, -30, 0, 30, 60].map((a) => ray(y, h, w, a, cy, fill)).join("");

const stripe = (y, x1, x2, h, fill) => {
  const w = x2 - x1;
  const goldW = w * 0.34;
  const sideW = (w - goldW) / 2;
  const goldX = x1 + sideW;
  const redX = goldX + goldW;
  return (
    `<rect x="${x1}" y="${y}" width="${sideW}" height="${h}" fill="${GREEN}"/>` +
    `<rect x="${goldX}" y="${y}" width="${goldW}" height="${h}" fill="${fill === GREEN ? GOLD : GOLD}"/>` +
    `<rect x="${redX}" y="${y}" width="${sideW}" height="${h}" fill="${RED}"/>`
  );
};

/* v1 "Rising Beam" — the OLD mark (rounded pills + dots) */
const OLD_MARK = (mark) =>
  `<path d="M24 22a8 8 0 0 1 16 0Z" fill="${GOLD}"/>` +
  `<rect x="7" y="22" width="20" height="9" rx="2.5" fill="${mark}"/>` +
  `<rect x="37" y="22" width="20" height="9" rx="2.5" fill="${mark}"/>` +
  `<rect x="28" y="22" width="8" height="28" rx="2.5" fill="${mark}"/>` +
  `<rect x="7" y="32.5" width="3.5" height="3.5" rx="1" fill="${GREEN}"/>` +
  `<rect x="53.5" y="32.5" width="3.5" height="3.5" rx="1" fill="${RED}"/>`;

/* 4 "Girder Sunrise" — recommended */
const MARK_A = (mark) =>
  rays(4.6, 4, 3, 18, GOLD) +
  `<path d="M22 22V18H25A7 7 0 0 1 39 18H42V22Z" fill="${GOLD}"/>` +
  `<rect x="27" y="24" width="10" height="25" fill="${mark}"/>` +
  `<path d="M10 22H54L57 25V31H10L7 28V25Z" fill="${mark}"/>` +
  `<path d="M21.5 49H42.5L45 51.5V53.5L42.5 56H21.5L19 53.5V51.5Z" fill="${mark}"/>` +
  stripe(59, 10, 54, 2);

/* 5 "Crested Girder" */
const MARK_B = (mark) =>
  rays(3.8, 4.5, 2.8, 19, GOLD) +
  `<path d="M22 23V19H24.5A7.5 7.5 0 0 1 39.5 19H42V23Z" fill="${GOLD}"/>` +
  `<rect x="26" y="25" width="12" height="25" fill="${mark}"/>` +
  `<path d="M15.5 23H48.5L52 26.5V32H12V26.5Z" fill="${mark}"/>` +
  `<path d="M21 50H43L46 54L43 57H21L18 54Z" fill="${mark}"/>` +
  stripe(60, 14, 50, 2);

/* 6 "Twin Flange" */
const MARK_C = (mark) =>
  rays(1.8, 3.6, 2.4, 16, GOLD) +
  `<path d="M23 20V16H25A7 7 0 0 1 39 16H41V20Z" fill="${GOLD}"/>` +
  `<rect x="28" y="27" width="8" height="17" fill="${mark}"/>` +
  `<path d="M11.5 20H52.5L55 22.5V24.5L52.5 27H11.5L9 24.5V22.5Z" fill="${mark}"/>` +
  `<path d="M17.5 44H46.5L49 46.5V48.5L46.5 51H17.5L15 48.5V46.5Z" fill="${mark}"/>` +
  stripe(54, 15, 49, 2);

const MARKS = [
  { key: "old", label: "OLD", svg: OLD_MARK },
  { key: "a4", label: "A4", svg: MARK_A },
  { key: "b5", label: "B5", svg: MARK_B },
  { key: "c6", label: "C6", svg: MARK_C },
];

const SIZES = [512, 64, 32, 16];

/* ---------------- sheet composer ---------------- */

const TILE_BG = { dark: "#0B0D0C", light: "#F4F1EA" };
const SHEET_BG = { dark: "#151815", light: "#E7E2D6" };
const INK = { dark: "#F4F1EA", light: "#10130F" };

function buildSheet(theme) {
  const m = 32;          // sheet margin
  const gap = 40;        // row gap
  const pad = { big: 24, small: 10 };
  const rowH = 512 + pad.big * 2; // 560
  const W = 32 + (512 + 48) + (64 + 24) + (32 + 24) + (16 + 24) + 32;
  const H = m + 4 * rowH + 3 * gap + m;

  let body = "";
  let y = m;
  for (const mk of MARKS) {
    let x = m;
    for (const s of SIZES) {
      const padX = s === 512 ? pad.big : pad.small;
      const tile = s + padX * 2;
      // tile
      body += `<rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="14" fill="${TILE_BG[theme]}"/>`;
      // mark scaled: 64-unit viewBox -> s px, centered in tile
      const off = padX + (tile - padX * 2 - s) / 2;
      const scale = s / 64;
      body += `<g transform="translate(${x + off},${y + off}) scale(${scale})">${mk.svg(INK[theme])}</g>`;
      x += tile + 24;
    }
    y += rowH + gap;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="100%" height="100%" fill="${SHEET_BG[theme]}"/>
  ${body}
</svg>`;
}

await mkdir("design/logo-concepts/preview", { recursive: true });
await mkdir("/home/z/my-project/download", { recursive: true });

for (const theme of ["dark", "light"]) {
  const svg = buildSheet(theme);
  const file = `design/logo-concepts/preview/v2-comparison-${theme}.png`;
  await sharp(Buffer.from(svg), { density: 96 }).png().toFile(file);
  await copyFile(file, `/home/z/my-project/download/tatari-v2-comparison-${theme}.png`);
  console.log(`✓ ${file}`);
}
console.log("done");
