/**
 * Render the raw logo concept SVGs to PNG so the geometry can be
 * inspected visually (16 / 32 / 64 / 256 px) before rolling out.
 * Internal tooling only — not part of the app build.
 */
import sharp from "sharp";
import { readFile, writeFile, mkdir } from "node:fs/promises";

const DIR = "design/logo-concepts";
const OUT = "design/logo-concepts/preview";
const sizes = [16, 32, 64, 256];

await mkdir(OUT, { recursive: true });

const concepts = [
  "concept-1-rising-beam",
  "concept-2-ta-sun-hand",
  "concept-3-diamond-gate",
];

for (const c of concepts) {
  const svg = await readFile(`${DIR}/${c}.svg`, "utf8");
  // contact sheet: one wide image with all sizes on dark + light rows
  const row = async (bg, label) => {
    const imgs = [];
    for (const s of sizes) {
      const buf = await sharp(Buffer.from(svg), { density: 72 * (256 / 64) })
        .resize(s, s)
        .png()
        .toBuffer();
      imgs.push({ buf, s });
    }
    const W = imgs.reduce((a, i) => a + i.s + 24, 24);
    const composite = imgs.map((i, k) => ({
      input: i.buf,
      left: 24 + imgs.slice(0, k).reduce((a, j) => a + j.s + 24, 0),
      top: 40,
    }));
    const H = 40 + 256 + 20;
    const svgLabel = Buffer.from(
      `<svg width="${W}" height="${H}"><rect width="100%" height="100%" fill="${bg}"/><text x="24" y="26" font-family="sans-serif" font-size="15" fill="${bg === "#0B0D0C" ? "#F4F1EA" : "#10130F"}">${label}</text></svg>`,
    );
    return sharp(svgLabel).composite(composite).png().toBuffer();
  };
  const dark = await row("#0B0D0C", `${c} — on dark`);
  const light = await row("#F4F1EA", `${c} — on light`);
  const meta = await sharp(dark).metadata();
  await sharp({ create: { width: meta.width, height: meta.height * 2, channels: 4, background: "#141816" } })
    .composite([
      { input: dark, left: 0, top: 0 },
      { input: light, left: 0, top: meta.height },
    ])
    .png()
    .toFile(`${OUT}/${c}.png`);
}

// also render each at 512 for a close look
for (const c of concepts) {
  const svg = await readFile(`${DIR}/${c}.svg`, "utf8");
  await sharp(Buffer.from(svg), { density: 72 * (512 / 64) })
    .resize(512, 512)
    .png()
    .toFile(`${OUT}/${c}-512.png`);
}
console.log("rendered to", OUT);
