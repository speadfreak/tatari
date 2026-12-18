/**
 * Regenerates the static brand SVG assets from the v3 "Solar Orbit"
 * geometry (src/components/brand/logo.tsx) — the same 64-unit grid, plus
 * full vector lockups built from scripts/brand-wordmark.json (Space
 * Grotesk 700 letterforms for TATARI, Noto Sans Ethiopic 700 for ታታሪ).
 *
 * Run once per brand change: node scripts/static-brand-svgs.mjs
 */
import { readFile, writeFile } from "node:fs/promises";

const WM = JSON.parse(await readFile("scripts/brand-wordmark.json", "utf8"));

/* ---------------- palette (brief §4) ---------------- */
const IVORY = "#F4F1EA";
const OBSIDIAN = "#101114";
const GOLD = "#D9A321"; // Imperial Gold
const GOLD_LIGHT = "#B9830F"; // deep imperial gold for light surfaces
const GREEN = "#087A49"; // Ethiopian Green
const RED = "#C23F27"; // tibeb red
const ON_GOLD_INK = "#171105";

/* ---------------- geometry (mirrors logo.tsx) ---------------- */
const RAY_ANGLES = [0, -34, 34, -68, 68];
const num = (v) => {
  const r = Math.round(v * 100) / 100;
  return Number.isInteger(r) ? String(r) : String(r);
};

const rays = (c) =>
  RAY_ANGLES.map((a) => {
    const t = a ? ` transform="rotate(${a} 32 20.5)"` : "";
    return `<rect x="30.5" y="7.4" width="3" height="3.8" fill="${c}"${t}/>`;
  }).join("");

const mark = (p, variant = "full") => {
  const orbitBack = variant === "full"
    ? `<g transform="rotate(-14 32 38)"><ellipse cx="32" cy="38" rx="14" ry="4.8" fill="none" stroke="${p.gold}" stroke-width="1.5" stroke-opacity="0.45"/></g>`
    : "";
  const sun = `<path d="M25.5 20.5A6.5 6.5 0 0 1 38.5 20.5Z" fill="${p.gold}"/>`;
  const crossbar = `<path d="M11 20.5H53V24.6L50.6 27H13.4L11 24.6Z" fill="${p.mark}"/>`;
  const stem = `<rect x="28.5" y="27" width="7" height="22" fill="${p.mark}"/>`;
  const ticks =
    `<rect x="26.3" y="51" width="3.2" height="2.6" fill="${p.green}"/>` +
    `<rect x="30.4" y="51" width="3.2" height="2.6" fill="${p.gold}"/>` +
    `<rect x="34.5" y="51" width="3.2" height="2.6" fill="${p.red}"/>`;
  if (variant === "bold") return sun + crossbar + stem + ticks;
  const orbitFront =
    `<g transform="rotate(-14 32 38)"><path d="M18 38A14 4.8 0 0 0 46 38" fill="none" stroke="${p.gold}" stroke-width="1.5" stroke-opacity="0.95"/></g>` +
    `<path d="M41.95 37.3L43.85 39.2L41.95 41.1L40.05 39.2Z" fill="${p.gold}"/>`;
  return orbitBack + sun + rays(p.gold) + crossbar + stem + ticks + orbitFront;
};

const markSvg = (p, variant = "full") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">${mark(p, variant)}</svg>\n`;

/* ---------------- lockups ---------------- */
function lockupHorizontal(p, height = 48, gap = 7) {
  const latH = height * 0.3;
  const amH = height * 0.2;
  const latW = (WM.latin.w / WM.latin.h) * latH;
  const amW = (WM.amharic.w / WM.amharic.h) * amH;
  const textX = height + gap;
  const W = num(textX + Math.max(latW, amW) + 2);
  const H = height;
  const latY = height * 0.245;
  const amY = latY + latH + height * 0.115;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    `<g transform="translate(0,0)">${mark(p)}</g>` +
    `<g transform="translate(${num(textX)},${num(latY)}) scale(${num(latH / WM.latin.h)})"><path d="${WM.latin.d}" fill="${p.mark}"/></g>` +
    `<g transform="translate(${num(textX)},${num(amY)}) scale(${num(amH / WM.amharic.h)})"><path d="${WM.amharic.d}" fill="${p.gold}"/></g>` +
    `</svg>\n`
  );
}

function lockupStacked(p, markH = 56, gap = 8) {
  const latH = markH * 0.24;
  const amH = markH * 0.16;
  const latW = (WM.latin.w / WM.latin.h) * latH;
  const amW = (WM.amharic.w / WM.amharic.h) * amH;
  const W = num(Math.max(markH, latW, amW) + 4);
  const H = num(markH + gap + latH + 2.2 + amH);
  const latY = markH + gap;
  const amY = latY + latH + 2.2;
  const cx = W / 2;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    `<g transform="translate(${num(cx - 32)},0)">${mark(p)}</g>` +
    `<g transform="translate(${num(cx - latW / 2)},${num(latY)}) scale(${num(latH / WM.latin.h)})"><path d="${WM.latin.d}" fill="${p.mark}"/></g>` +
    `<g transform="translate(${num(cx - amW / 2)},${num(amY)}) scale(${num(amH / WM.amharic.h)})"><path d="${WM.amharic.d}" fill="${p.gold}"/></g>` +
    `</svg>\n`
  );
}

const profileIcon = (p) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512">` +
  `<rect width="64" height="64" rx="14" fill="${OBSIDIAN}"/>` +
  `<g transform="translate(32,32) scale(0.8) translate(-32,-32)">${mark(p)}</g>` +
  `</svg>\n`;

/* ---------------- write ---------------- */
const HEADER = (v) =>
  `<!-- Tatari — ${v}. Original geometry, hand-authored on a 64-unit grid.\n     Wordmark letterforms: Space Grotesk 700 / Noto Sans Ethiopic 700.\n     Designed & developed by Joseph James. -->\n`;

const DARK = { mark: IVORY, gold: GOLD, green: GREEN, red: RED };
const LIGHT = { mark: OBSIDIAN, gold: GOLD_LIGHT, green: GREEN, red: RED };
const MONO_W = { mark: "#FFFFFF", gold: "#FFFFFF", green: "#FFFFFF", red: "#FFFFFF" };
const MONO_B = { mark: "#000000", gold: "#000000", green: "#000000", red: "#000000" };
const MONO_G = { mark: GOLD, gold: GOLD, green: GOLD, red: GOLD };
const ON_GOLD = { mark: ON_GOLD_INK, gold: ON_GOLD_INK, green: ON_GOLD_INK, red: ON_GOLD_INK };

await writeFile("public/brand/tatari-mark.svg", HEADER(`mark, color on dark`) + markSvg(DARK));
await writeFile("public/brand/tatari-mark-on-light.svg", HEADER(`mark, color on light`) + markSvg(LIGHT));
await writeFile("public/brand/tatari-mark-mono-white.svg", HEADER(`mark, mono white`) + markSvg(MONO_W));
await writeFile("public/brand/tatari-mark-mono-black.svg", HEADER(`mark, mono black`) + markSvg(MONO_B));
await writeFile("public/brand/tatari-mark-mono-gold.svg", HEADER(`mark, mono gold`) + markSvg(MONO_G));
await writeFile("public/brand/tatari-mark-on-gold.svg", HEADER(`mark, on gold`) + markSvg(ON_GOLD));
await writeFile("public/brand/tatari-logo-horizontal.svg", HEADER(`horizontal lockup, dark`) + lockupHorizontal(DARK));
await writeFile("public/brand/tatari-logo-horizontal-on-light.svg", HEADER(`horizontal lockup, light`) + lockupHorizontal(LIGHT));
await writeFile("public/brand/tatari-logo-stacked.svg", HEADER(`stacked lockup, dark`) + lockupStacked(DARK));
await writeFile("public/brand/tatari-profile-icon.svg", HEADER(`social profile icon (square, obsidian)`) + profileIcon(DARK));
await writeFile(
  "public/safari-pinned-tab.svg",
  `<!-- Tatari Safari pinned-tab mask — pure monochrome silhouette of the\n     "Solar Orbit" mark. Safari tints it with the theme color. -->\n` +
    markSvg(MONO_B),
);

console.log("✓ 11 static brand SVGs regenerated (Solar Orbit v3)");
