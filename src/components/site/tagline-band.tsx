import type { SectionTagline } from "@/lib/slogans";

/**
 * Section tagline band — the one honest line per audience, EN + አማርኛ
 * always together (bilingual parity is structural). Values come from the
 * i18n dictionaries with the Super Admin `section_taglines` override.
 * Never promises income, hiring or speed — see docs/I18N_REVIEW.md.
 */
export function TaglineBand({ tagline }: { tagline: SectionTagline }) {
  return (
    <p className="mt-5 inline-flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-full border border-gold/30 bg-gold-soft px-4 py-2">
      <span className="font-display text-sm font-semibold text-gold">{tagline.en}</span>
      <span aria-hidden="true" className="hidden text-gold/40 sm:inline">·</span>
      <span className="font-ethiopic text-sm text-gold/90" lang="am">{tagline.am}</span>
    </p>
  );
}
