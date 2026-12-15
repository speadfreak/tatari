/**
 * Regenerates the static brand SVG assets from the v2 "Girder Sunrise"
 * geometry (src/components/brand/logo.tsx Concept 4). Run once per brand
 * change: node scripts/static-brand-svgs.mjs
 */
import { writeFile } from "node:fs/promises";

const mark = (markColor, sunColor, g, gold, r) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <path d="M22 22V18H25A7 7 0 0 1 39 18H42V22Z" fill="${sunColor}"/>
  <rect x="27" y="24" width="10" height="25" fill="${markColor}"/>
  <path d="M10 22H54L57 25V31H10L7 28V25Z" fill="${markColor}"/>
  <path d="M21.5 49H42.5L45 51.5V53.5L42.5 56H21.5L19 53.5V51.5Z" fill="${markColor}"/>
  <rect x="10" y="59" width="14.5" height="2" fill="${g ?? markColor}"/>
  <rect x="24.5" y="59" width="15" height="2" fill="${gold ?? markColor}"/>
  <rect x="39.5" y="59" width="14.5" height="2" fill="${r ?? markColor}"/>
</svg>\n`;

const MONO_COMMENT = (v) =>
  `<!-- Tatari mark — "Girder Sunrise" v2, ${v}. Designed by Joseph James. -->\n`;

await writeFile("public/brand/tatari-mark.svg",
  `<!-- Tatari mark — "Girder Sunrise" v2, full color on dark. Designed by Joseph James. -->\n` +
  mark("#F4F1EA", "#E8A317", "#1E9E5A", "#E8A317", "#D64A2F"));

await writeFile("public/brand/tatari-mark-mono-white.svg",
  MONO_COMMENT("mono white") + mark("#FFFFFF", "#FFFFFF"));

await writeFile("public/brand/tatari-mark-mono-black.svg",
  MONO_COMMENT("mono black") + mark("#000000", "#000000"));

await writeFile("public/brand/tatari-mark-mono-gold.svg",
  MONO_COMMENT("mono gold") + mark("#E8A317", "#E8A317"));

await writeFile("public/brand/tatari-mark-on-gold.svg",
  MONO_COMMENT("on gold") + mark("#171105", "#171105"));

await writeFile("public/brand/tatari-mark-on-light.svg",
  `<!-- Tatari mark — "Girder Sunrise" v2, full color on light. Designed by Joseph James. -->\n` +
  mark("#10130F", "#C98F10", "#188A4C", "#C98F10", "#C23F27"));

await writeFile("public/safari-pinned-tab.svg",
  `<!-- Tatari Safari pinned-tab mask — pure monochrome silhouette of the
       "Girder Sunrise" mark. Safari tints it with the theme color. -->
` + mark("#000", "#000"));

console.log("✓ 7 static brand SVGs regenerated (Girder Sunrise v2)");
