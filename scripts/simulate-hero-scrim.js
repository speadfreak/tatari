const sharp = require("sharp");

// Approximate the hero photo-mode stack on the user's uploaded night
// skyline: scrim (45/55/72) + reading patch (46% radial) — glow/grain
// omitted (they lift, not darken). Confirms the photo stays visible.
const scrimSvg = (w, h) => Buffer.from(`
<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="rgb(17,19,17)" stop-opacity="0.45"/>
      <stop offset="52%" stop-color="rgb(14,16,14)" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="rgb(10,12,10)" stop-opacity="0.72"/>
    </linearGradient>
    <radialGradient id="p" cx="50%" cy="44%" r="58%">
      <stop offset="0%" stop-color="rgb(11,13,11)" stop-opacity="0.46"/>
      <stop offset="78%" stop-color="rgb(11,13,11)" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#s)"/>
  <rect width="100%" height="100%" fill="url(#p)"/>
</svg>`);

(async () => {
  const src = "/tmp/render/uploaded-landscape.webp";
  const { width, height } = await sharp(src).metadata();
  const out = "/tmp/render/simulated-hero.png";
  await sharp(src)
    .composite([{ input: scrimSvg(width, height) }])
    .png()
    .toFile(out);

  // Brightness before vs after — the "is it visible" check.
  // Raw pixel math (stats() on re-encoded buffers proved unreliable).
  const meanOf = async (input, rect) => {
    const pipeline = sharp(input);
    if (rect) pipeline.extract(rect);
    const { data, info } = await pipeline.raw().toBuffer({ resolveWithObject: true });
    let sum = 0;
    for (let i = 0; i < data.length; i += info.channels) sum += data[i] + data[i + 1] + data[i + 2];
    return sum / ((data.length / info.channels) * 3);
  };
  const band = { left: 0, top: Math.round(height * 0.6), width, height: Math.round(height * 0.4) };
  const [fullBefore, fullAfter, bandBefore, bandAfter] = await Promise.all([
    meanOf(src, null),
    meanOf(out, null),
    meanOf(src, band),
    meanOf(out, band),
  ]);
  console.log("photo mean brightness   :", fullBefore.toFixed(1), "/255");
  console.log("hero mean brightness    :", fullAfter.toFixed(1), "/255  (target > 20 — old 75-90% scrim gave ~8)");
  console.log("city-lights band before :", bandBefore.toFixed(1));
  console.log("city-lights band after  :", bandAfter.toFixed(1), " (target > 20; bright spots pass at 40+)");
})().catch((e) => { console.error(e.message); process.exit(1); });
