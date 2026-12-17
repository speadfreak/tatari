// Visual verification: does the uploaded hero photo actually RENDER
// (opacity > 0, naturalWidth > 0) on the live landing at phone + desktop
// widths? Captures screenshots and prints in-page evidence.
import { chromium } from "playwright";

const URL = process.env.TARGET_URL ?? "https://tatari-gold.vercel.app";
const OUT = process.env.OUT_DIR ?? "/tmp/render";

const browser = await chromium.launch();
for (const [name, vp] of [["390", { width: 390, height: 844 }], ["1440", { width: 1440, height: 900 }]]) {
  const page = await browser.newPage({ viewport: vp, deviceScaleFactor: 1 });
  await page.goto(URL, { waitUntil: "networkidle", timeout: 60000 });
  // Give the crossfade (700ms) and Ken Burns a beat.
  await page.waitForTimeout(2500);
  const evidence = await page.evaluate(() => {
    const layer = document.querySelector("[data-hero-media]");
    if (!layer) return { layer: false };
    const img = layer.querySelector("img");
    const imgEl = img;
    const style = imgEl ? getComputedStyle(imgEl) : null;
    const credits = Array.from(layer.querySelectorAll("p")).map((p) => p.textContent?.trim());
    return {
      layer: true,
      imgSrc: imgEl?.getAttribute("src") ?? null,
      complete: imgEl?.complete ?? false,
      naturalWidth: imgEl?.naturalWidth ?? 0,
      opacity: style?.opacity ?? null,
      currentSrc: imgEl?.currentSrc ?? null,
      credits,
    };
  });
  console.log(`--- ${name}px ---`);
  console.log(JSON.stringify(evidence, null, 2));
  await page.screenshot({ path: `${OUT}/hero-${name}.png` });
  await page.close();
}
await browser.close();
console.log("done");
