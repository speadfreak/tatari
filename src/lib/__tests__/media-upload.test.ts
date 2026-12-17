import { describe, it, expect } from "vitest";
import sharp from "sharp";
import {
  MEDIA_UPLOAD_MAX_BYTES,
  packUrls,
  processHeroImage,
  validateUpload,
} from "@/lib/media-upload";

/** Build a deterministic test image (portrait, like a phone photo). */
async function makePortraitImage(width = 1200, height = 1600): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 232, g: 163, b: 23 }, // brand gold
    },
  })
    .jpeg({ quality: 90 })
    .toBuffer();
}

describe("media upload pipeline — device image to hero pack", () => {
  it("produces the full variant set: landscape AVIF/WebP at 1920+1080, phone crop 9:16, blur", async () => {
    const src = await makePortraitImage();
    const pack = await processHeroImage(src);

    expect(pack.width).toBe(1200);
    expect(pack.height).toBe(1600);

    const names = pack.variants.map((v) => `${v.variant}-${v.format}`);
    expect(names).toEqual([
      "landscape-1920-avif",
      "landscape-1920-webp",
      "landscape-1080-avif",
      "landscape-1080-webp",
      "portrait-828-avif",
      "portrait-828-webp",
    ]);

    const l1920 = pack.variants.find((v) => v.variant === "landscape-1920")!;
    expect(l1920.width).toBe(1920);
    expect(l1920.height).toBe(1080);
    expect(l1920.contentType).toBe("image/avif");

    const p828w = pack.variants.find((v) => v.variant === "portrait-828" && v.format === "webp")!;
    expect(p828w.width).toBe(828);
    expect(p828w.height).toBe(1472); // full-height 9:16 phone crop

    // Every variant decodes as a real image of the right dimensions.
    // (sharp reports AVIF's container format as "heif" — AVIF IS HEIF.)
    for (const v of pack.variants) {
      const meta = await sharp(v.bytes).metadata();
      expect(meta.width).toBe(v.width);
      expect(meta.height).toBe(v.height);
      expect(v.format === "avif" ? meta.format === "heif" : meta.format === v.format).toBe(true);
    }
  });

  it("emits an instant-paint blur placeholder as a webp data URI", async () => {
    const pack = await processHeroImage(await makePortraitImage());
    expect(pack.blur).toMatch(/^data:image\/webp;base64,/);
    expect(pack.blur.length).toBeLessThan(4000);
  });

  it("keeps generated variants far below the upload budget", async () => {
    const pack = await processHeroImage(await makePortraitImage());
    const total = pack.variants.reduce((a, v) => a + v.size, 0);
    expect(total).toBeLessThan(MEDIA_UPLOAD_MAX_BYTES); // pack < one upload
    for (const v of pack.variants) expect(v.size).toBeGreaterThan(0);
  });

  it("builds hero_media URLs from the pack id in the exact shape HeroMedia expects", () => {
    const urls = packUrls("mabc123");
    expect(urls.url).toBe("/api/media/mabc123/landscape-1080-webp");
    expect(urls.avif).toBe(
      "/api/media/mabc123/landscape-1920-avif 1920w, /api/media/mabc123/landscape-1080-avif 1080w",
    );
    expect(urls.portraitUrl).toBe("/api/media/mabc123/portrait-828-webp");
    expect(urls.portraitAvif).toContain("portrait-828-avif 828w");
  });

  it("rejects wrong mime types and oversized files before any processing", () => {
    expect(validateUpload("application/pdf", 1000)).toMatch(/Unsupported file type/);
    expect(validateUpload("image/jpeg", 0)).toMatch(/Empty file/);
    expect(validateUpload("image/jpeg", MEDIA_UPLOAD_MAX_BYTES + 1)).toMatch(/limit is 4MB/);
    expect(validateUpload("image/jpeg", 1024)).toBeNull();
    expect(validateUpload("image/webp", 1024)).toBeNull();
  });
});
