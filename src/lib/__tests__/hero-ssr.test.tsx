import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LocaleProvider } from "@/lib/i18n";
import { HeroHeadline } from "@/components/site/hero-headline";
import { DEFAULT_SLOGANS } from "@/lib/slogans";
import { en } from "@/lib/i18n/en";

/**
 * The static fallback contract: the server HTML must contain the complete
 * sentence "Your skill is your strength." (first enabled slogan) so SEO
 * crawlers, no-JS visitors and screen readers get the real headline before
 * any JavaScript runs. Reduced motion renders exactly the same static word.
 */

function render(locale: "en" | "am" = "en", intro = true): string {
  return renderToStaticMarkup(
    <LocaleProvider initialLocale={locale}>
      <HeroHeadline items={DEFAULT_SLOGANS} intro={intro} />
    </LocaleProvider>,
  );
}

/** Extract visible text: tags stripped, &nbsp; normalized, sr-only spans
    removed (they duplicate the visible word for screen readers). */
function textOf(html: string): string {
  return html
    .replace(/<span [^>]*class="sr-only"[^>]*>[\s\S]*?<\/span>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

describe("hero headline — server HTML fallback", () => {
  it("renders the full static sentence in the server HTML", () => {
    const html = render();
    const text = textOf(html);
    // All headline words (lead + reserved-width sizer + animated word) are
    // present in the no-JS HTML, with the trailing period completing the
    // sentence for crawlers and no-JS visitors.
    expect(text).toMatch(/Your skill is your (strength\s*)+\./);
  });

  it("renders the Amharic line below the headline", () => {
    const text = textOf(render());
    expect(text).toMatch(/ችሎታዎ (ጥንካሬዎ\s*)+ነው።/);
    expect(render()).toContain('lang="am"');
  });

  it("renders the Amharic sentence itself as the h1 in the Amharic locale", () => {
    const text = textOf(render("am"));
    expect(text).toContain("ችሎታዎ");
    expect(text).toContain("ነው።");
    // The duplicate AM sub-line is hidden in the Amharic locale.
    expect(text).not.toContain("Your skill is your");
  });

  it("marks rotation aria-live=off so word swaps stay silent for screen readers", () => {
    const html = render();
    expect(html).toContain('aria-live="off"');
  });

  it("renders the static word for screen readers exactly once, outside the aria-hidden swap layer", () => {
    const html = render();
    expect(html).toContain("sr-only");
    // The visible word lives in an aria-hidden swap layer (sizer + animated
    // = 2 renderings); the real text is ONE sr-only sibling — so the h1
    // reads cleanly and copy-paste never triples the word.
    expect((html.match(/sr-only/g) ?? []).length).toBe(2); // EN word + AM line
  });

  it("keeps the bare word in the invisible reserved-width sizer (zero CLS by construction)", () => {
    const html = render();
    const longest = DEFAULT_SLOGANS.reduce((a, b) => (b.en.length > a.en.length ? b : a)).en;
    expect(html).toContain(`>${longest}</span>`); // invisible sizer span
  });

  it("hugs the sentence period to the rotating word — never a stray dot (reserved-width fix)", () => {
    const html = render();
    // The period is rendered INSIDE the animated word span, so it sits
    // right after the current word ("future.") and slides with it.
    expect((html.match(/>strength\.<\/span>/g) ?? []).length).toBe(2); // animated + sr-only
    // There is no period-only span floating after the reserved-width box.
    expect(html).not.toContain("<span>.</span>");
  });

  it("dict fallback headline equals the first enabled slogan composition", () => {
    const first = DEFAULT_SLOGANS[0];
    expect(`${en.hero.sloganLeadEn} ${first.en}.`).toBe("Your skill is your strength.");
    expect(en.hero.title2).toBe("strength.");
  });
});
