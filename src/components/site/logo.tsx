"use client";

/**
 * Site logo — thin compatibility layer over the code-first brand kit
 * (src/components/brand/logo.tsx). The whole site renders through this
 * file, so the mark switches brand-wide from one place.
 *
 * v3 "Solar Orbit" is the shipped mark (favicon, PWA icons, OG image,
 * splash and preloader are all regenerated from the same geometry).
 */
import { LogoFull, LogoMark } from "@/components/brand/logo";

export { LogoMark, LogoFull, LogoStacked, Wordmark } from "@/components/brand/logo";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    /* Navbar lockup: 44/38px mark with a soft shadow — crisp over the hero,
       photo or scene, and readable at a glance. */
    <LogoFull
      size={compact ? 38 : 44}
      className="drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
    />
  );
}
