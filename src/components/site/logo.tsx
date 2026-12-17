"use client";

/**
 * Site logo — thin compatibility layer over the code-first brand kit
 * (src/components/brand/logo.tsx). The whole site renders through this
 * file, so switching the concept here switches it everywhere.
 *
 * Concept 4 "Girder Sunrise" — the v2 refined mark — is the shipped
 * default; 1-3 (v1) and 5-6 (v2 alternates) remain available
 * (see /brand-preview).
 */
import { LogoFull, LogoMark, type LogoConcept } from "@/components/brand/logo";

export { LogoMark, LogoFull, LogoStacked, Wordmark } from "@/components/brand/logo";

/** The shipped mark concept. Change to 1/2/3/5/6 to swap brand-wide. */
const SHIPPED_CONCEPT: LogoConcept = 4;

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    /* Navbar lockup: the mark was 34/30px — too small to read the girder
       detail at a glance (and invisible over a photo backdrop). 44/38 with
       a soft shadow keeps it crisp on any hero, photo or scene. */
    <LogoFull
      size={compact ? 38 : 44}
      concept={SHIPPED_CONCEPT}
      wordmarkClassName="text-[1.2rem] sm:text-[1.35rem]"
      className="drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
    />
  );
}
