import { chromium } from "playwright";
const browser = await chromium.launch();
const url = "http://localhost:3111/work-manager";
for (const [name, w, h] of [["wm-390", 390, 844], ["wm-1440", 1440, 900]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.screenshot({ path: `/tmp/render/${name}.png`, fullPage: false });
  await page.close();
}
await browser.close();
console.log("shots done");
