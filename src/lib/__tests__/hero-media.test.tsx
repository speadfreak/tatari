import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HeroMedia } from "@/components/hero/hero-media";
import { BUNDLED_HERO_MEDIA } from "@/lib/hero-bundle";

// The experience config must be testable without a database — mock the
// prisma layer so getExperienceConfig exercises its pure default path.
vi.mock("@/lib/db", () => ({
  prisma: {},
  safeDb: vi.fn(async () => null),
  isDbConfigured: () => false,
}));

const { parseHeroMedia, getExperienceConfig } = await import("@/lib/experience");

/**
 * The licensed hero photo contract: AVIF/WebP at 1920 + 1080, a separate
 * phone crop, an instant blur placeholder, fetchpriority="high" (the hero
 * IS the LCP), the charcoal scrim + amber horizon + film grain stack, and
 * honest attribution — credit and license printed on the hero itself.
 */
function photoHtml(): string {
  return renderToStaticMarkup(<HeroMedia media={BUNDLED_HERO_MEDIA} onFail={() => {}} />);
}

describe("HeroMedia — licensed photo layer", () => {
  it("renders a <picture> with AVIF and WebP landscape sources at 1920w and 1080w", () => {
    const html = photoHtml();
    expect(html).toContain("<picture");
    expect(html).toContain("hero-1920.avif 1920w");
    expect(html).toContain("hero-1080.avif 1080w");
    expect(html).toContain("hero-1920.webp 1920w");
    expect(html).toContain("hero-1080.webp 1080w");
  });

  it("serves a separate portrait crop to phones (<= 640px)", () => {
    const html = photoHtml();
    expect(html).toContain('media="(max-width: 640px)"');
    expect(html).toContain("hero-portrait-828.avif");
    expect(html).toContain("hero-portrait-828.webp");
  });

  it("marks the hero photo as the LCP candidate: fetchpriority=high + eager", () => {
    const html = photoHtml();
    // React 19 emits the attribute camelCased — HTML attribute names are
    // case-insensitive, so the browser honours it either way.
    expect(html).toMatch(/fetchPriority="high"/i);
    expect(html).toContain('loading="eager"');
    expect(html).toContain('decoding="async"');
  });

  it("paints an instant blur placeholder behind the image", () => {
    const html = photoHtml();
    expect(html).toContain("data:image/webp;base64,UklGR");
    expect(html).toContain("blur-md");
  });

  it("runs the 20s Ken Burns zoom on the photo wrapper", () => {
    expect(photoHtml()).toContain("ken-burns");
  });

  it("overlays the charcoal scrim, amber horizon glow and film grain", () => {
    const html = photoHtml();
    expect(html).toContain("var(--hero-scrim-top)");
    expect(html).toContain("var(--hero-scrim-bottom)");
    expect(html).toContain("hero-grain");
    expect(html).toContain("radial-gradient(62% 44% at 50% 90%");
  });

  it("prints honest attribution on the hero (credit + license)", () => {
    const html = photoHtml();
    expect(html).toContain("Iwad22 / Wikimedia Commons");
    expect(html).toContain("CC BY-SA 4.0 (cropped)");
  });

  it("degrades to a single-URL media slot without variant fields (admin custom link)", () => {
    const html = renderToStaticMarkup(
      <HeroMedia
        media={{
          url: "https://example.com/site.jpg",
          poster: "",
          credit: "A. Photographer",
          license: "Pexels License",
        }}
        onFail={() => {}}
      />,
    );
    expect(html).toContain("https://example.com/site.jpg");
    // No variant sources — the single URL covers every screen via object-cover.
    expect(html).not.toContain("<source");
    // Still attributed honestly.
    expect(html).toContain("A. Photographer");
    expect(html).toContain("Pexels License");
  });
});

describe("hero media parsing + defaults (honest media pipeline)", () => {
  it("refuses media without credit or license — never renders unattributed", () => {
    expect(parseHeroMedia(null)).toBeNull();
    expect(parseHeroMedia("not json")).toBeNull();
    expect(
      parseHeroMedia(JSON.stringify({ url: "/x.webp", credit: "", license: "" })),
    ).toBeNull();
    expect(
      parseHeroMedia(JSON.stringify({ url: "/x.webp", credit: "A", license: "CC0" })),
    ).not.toBeNull();
  });

  it("keeps the optional responsive variant fields when present", () => {
    const parsed = parseHeroMedia(
      JSON.stringify({
        url: "/x.webp",
        credit: "A",
        license: "CC0",
        avif: "/a.avif 1920w",
        portraitUrl: "/p.webp",
        blur: "data:image/webp;base64,xx",
      }),
    );
    expect(parsed?.avif).toBe("/a.avif 1920w");
    expect(parsed?.portraitUrl).toBe("/p.webp");
    expect(parsed?.blur).toBe("data:image/webp;base64,xx");
  });

  it("defaults to photo mode with the bundled licensed pack when nothing is stored", async () => {
    const cfg = await getExperienceConfig();
    expect(cfg.heroMode).toBe("photo");
    const media = cfg.heroMedia!; // never null by contract — bundled fallback
    expect(media).toEqual(BUNDLED_HERO_MEDIA);
    expect(media.credit).toContain("Iwad22");
    expect(media.license).toContain("CC BY-SA 4.0");
    expect(media.sourceUrl).toContain("commons.wikimedia.org");
  });
});
