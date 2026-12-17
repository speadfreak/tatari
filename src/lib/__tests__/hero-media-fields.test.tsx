import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HeroMediaFields } from "@/components/admin/hero-media-fields";

/**
 * The Super Admin "bg pics link" form: fields prefill from the stored
 * override, the URL is live-previewed with an honest load state, and the
 * optional responsive-variant inputs exist with their server-action names.
 */
function html(stored: Parameters<typeof HeroMediaFields>[0]["stored"]): string {
  return renderToStaticMarkup(<HeroMediaFields stored={stored} />);
}

describe("HeroMediaFields — admin media form", () => {
  const stored = {
    url: "/hero/hero-1080.webp",
    poster: "",
    credit: "Photo: Iwad22 / Wikimedia Commons",
    license: "CC BY-SA 4.0 (cropped)",
    avif: "/hero/hero-1920.avif 1920w, /hero/hero-1080.avif 1080w",
    webp: "/hero/hero-1920.webp 1920w, /hero/hero-1080.webp 1080w",
    portraitUrl: "/hero/hero-portrait-828.webp",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:x",
  };

  it("renders every server-action field with the correct names", () => {
    const h = html(stored);
    for (const name of [
      "hero_media_url",
      "hero_media_poster",
      "hero_media_credit",
      "hero_media_license",
      "hero_media_avif",
      "hero_media_webp",
      "hero_media_portrait",
      "hero_media_source",
    ]) {
      expect(h).toContain(`name="${name}"`);
    }
  });

  it("prefills from the stored override so the admin sees what is live", () => {
    const h = html(stored);
    // defaultValue renders as the value attribute in static markup.
    expect(h).toContain('value="/hero/hero-1080.webp"');
    expect(h).toContain("Iwad22 / Wikimedia Commons");
    expect(h).toContain("CC BY-SA 4.0 (cropped)");
    expect(h).toContain("hero-portrait-828.webp");
  });

  it("starts in the honest idle state when no override exists", () => {
    const h = html(null);
    expect(h).toContain("the bundled licensed pack is used");
  });
});
