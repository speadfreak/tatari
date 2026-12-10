"use client";

/**
 * Site logo — thin compatibility layer over the code-first brand kit
 * (src/components/brand/logo.tsx). The whole site renders through this
 * file, so switching the concept here switches it everywhere.
 *
 * Concept 1 "Rising Beam" is the shipped default; 2 and 3 remain
 * available as alternates (see /brand-preview).
 */
import { LogoFull, LogoMark, type LogoConcept } from "@/components/brand/logo";

export { LogoMark, LogoFull, LogoStacked, Wordmark } from "@/components/brand/logo";

/** The shipped mark concept. Change to 2 or 3 to swap brand-wide. */
const SHIPPED_CONCEPT: LogoConcept = 1;

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <LogoFull size={compact ? 30 : 34} concept={SHIPPED_CONCEPT} />
  );
}
