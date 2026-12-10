"use client";

/**
 * TATARI brand system — code-first logo kit.
 *
 * Three original concepts were designed for the Tatari mark (see
 * /brand-preview and docs/BRAND_GUIDELINES.md). Concept 1 — "Rising
 * Beam" — is the shipped default: a bold geometric T whose crossbar is
 * a steel beam split by a sunrise, with tibeb weave ticks. Concepts 2
 * and 3 stay available as alternates via the `concept` prop.
 *
 * All concepts: original hand-authored geometry on a 64-unit grid,
 * no thin hairlines, one-color readable, no baked-in effects.
 *
 * Designed & developed by Joseph James.
 */

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type LogoVariant = "color" | "mono" | "onGold";
export type LogoConcept = 1 | 2 | 3;

const EASE = [0.16, 1, 0.3, 1] as const;

function palette(variant: LogoVariant) {
  if (variant === "mono") return { mark: "currentColor", gold: "currentColor", green: "currentColor", red: "currentColor", sunFill: false };
  if (variant === "onGold") return { mark: "#171105", gold: "#171105", green: "#171105", red: "#171105", sunFill: false };
  // color — adapts to theme via design tokens
  return { mark: "var(--ink)", gold: "var(--gold)", green: "var(--green)", red: "var(--red)", sunFill: true };
}

/* ------------------------------------------------------------------ */
/* Concept 1 — "Rising Beam" (default)                                 */
/* ------------------------------------------------------------------ */

export function RisingBeamMark({
  size = 36,
  variant = "color",
  animated = false,
  className,
}: {
  size?: number;
  variant?: LogoVariant;
  animated?: boolean;
  className?: string;
}) {
  const p = palette(variant);
  const reduce = useReducedMotion();
  const anim = animated && !reduce;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={cn("shrink-0 tatari-logo", className)}
      aria-hidden="true"
    >
      {/* sunrise half-disc rising from behind the beam */}
      <motion.path
        d="M24 22a8 8 0 0 1 16 0Z"
        fill={p.gold}
        className="logo-sun"
        initial={anim ? { opacity: 0, y: 8 } : false}
        animate={anim ? { opacity: 1, y: 0 } : undefined}
        transition={{ delay: 0.1, duration: 0.5, ease: EASE }}
      />
      {/* beam segments — the horizon, split by the sunrise */}
      <motion.rect
        x="7" y="22" width="20" height="9" rx="2.5"
        fill={p.mark}
        initial={anim ? { opacity: 0, scaleX: 0 } : false}
        animate={anim ? { opacity: 1, scaleX: 1 } : undefined}
        transition={{ delay: 0.35, duration: 0.45, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "0%", transformOrigin: "left center" } : undefined}
      />
      <motion.rect
        x="37" y="22" width="20" height="9" rx="2.5"
        fill={p.mark}
        initial={anim ? { opacity: 0, scaleX: 0 } : false}
        animate={anim ? { opacity: 1, scaleX: 1 } : undefined}
        transition={{ delay: 0.35, duration: 0.45, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "100%", transformOrigin: "right center" } : undefined}
      />
      {/* stem — the built column */}
      <motion.rect
        x="28" y="22" width="8" height="28" rx="2.5"
        fill={p.mark}
        initial={anim ? { opacity: 0, scaleY: 0 } : false}
        animate={anim ? { opacity: 1, scaleY: 1 } : undefined}
        transition={{ delay: 0.5, duration: 0.5, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originY: "0%", transformOrigin: "center top" } : undefined}
      />
      {/* tibeb weave ticks */}
      <motion.rect
        x="7" y="32.5" width="3.5" height="3.5" rx="1"
        fill={variant === "mono" || variant === "onGold" ? p.mark : p.green}
        initial={anim ? { opacity: 0, scale: 0 } : false}
        animate={anim ? { opacity: 1, scale: 1 } : undefined}
        transition={{ delay: 0.78, duration: 0.3, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "50%", originY: "50%", transformOrigin: "center" } : undefined}
      />
      <motion.rect
        x="53.5" y="32.5" width="3.5" height="3.5" rx="1"
        fill={variant === "mono" || variant === "onGold" ? p.mark : p.red}
        initial={anim ? { opacity: 0, scale: 0 } : false}
        animate={anim ? { opacity: 1, scale: 1 } : undefined}
        transition={{ delay: 0.86, duration: 0.3, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "50%", originY: "50%", transformOrigin: "center" } : undefined}
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Concept 2 — "ታ Sun-Hand" (alternate)                                */
/* ------------------------------------------------------------------ */

export function TaSunHandMark({
  size = 36,
  variant = "color",
  animated = false,
  className,
}: {
  size?: number;
  variant?: LogoVariant;
  animated?: boolean;
  className?: string;
}) {
  const p = palette(variant);
  const reduce = useReducedMotion();
  const anim = animated && !reduce;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={cn("shrink-0", className)} aria-hidden="true">
      <motion.rect x="10" y="10" width="44" height="8" rx="2.5" fill={p.mark}
        initial={anim ? { opacity: 0, scaleX: 0 } : false} animate={anim ? { opacity: 1, scaleX: 1 } : undefined}
        transition={{ delay: 0.1, duration: 0.4, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "0%", transformOrigin: "left center" } : undefined} />
      <motion.rect x="46" y="10" width="8" height="44" rx="2.5" fill={p.mark}
        initial={anim ? { opacity: 0, scaleY: 0 } : false} animate={anim ? { opacity: 1, scaleY: 1 } : undefined}
        transition={{ delay: 0.3, duration: 0.4, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originY: "0%", transformOrigin: "center top" } : undefined} />
      <motion.rect x="10" y="28" width="44" height="8" rx="2.5" fill={p.mark}
        initial={anim ? { opacity: 0, scaleX: 0 } : false} animate={anim ? { opacity: 1, scaleX: 1 } : undefined}
        transition={{ delay: 0.45, duration: 0.4, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "100%", transformOrigin: "right center" } : undefined} />
      <motion.path d="M20 36c0 8 4 12 9 12s9-4 9-12" stroke={p.mark} strokeWidth="6.5" strokeLinecap="round" fill="none"
        initial={anim ? { opacity: 0, pathLength: 0 } : false} animate={anim ? { opacity: 1, pathLength: 1 } : undefined}
        transition={{ delay: 0.65, duration: 0.5, ease: EASE }} />
      <motion.circle cx="29" cy="44" r="5" fill={p.gold} stroke={p.sunFill ? "none" : p.mark} strokeWidth={p.sunFill ? 0 : 2.5}
        className="logo-sun"
        initial={anim ? { opacity: 0, y: 6 } : false} animate={anim ? { opacity: 1, y: 0 } : undefined}
        transition={{ delay: 0.85, duration: 0.4, ease: EASE }} />
      <motion.rect x="10" y="20.5" width="3.5" height="3.5" rx="1" fill={variant === "mono" || variant === "onGold" ? p.mark : p.green}
        initial={anim ? { opacity: 0 } : false} animate={anim ? { opacity: 1 } : undefined}
        transition={{ delay: 1, duration: 0.3 }} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Concept 3 — "Diamond Gate" (alternate)                              */
/* ------------------------------------------------------------------ */

export function DiamondGateMark({
  size = 36,
  variant = "color",
  animated = false,
  className,
}: {
  size?: number;
  variant?: LogoVariant;
  animated?: boolean;
  className?: string;
}) {
  const p = palette(variant);
  const reduce = useReducedMotion();
  const anim = animated && !reduce;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={cn("shrink-0", className)} aria-hidden="true">
      <motion.circle cx="32" cy="31" r="10" fill={p.gold} className="logo-sun"
        initial={anim ? { opacity: 0, scale: 0.6 } : false} animate={anim ? { opacity: 1, scale: 1 } : undefined}
        transition={{ delay: 0.15, duration: 0.5, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "50%", originY: "50%", transformOrigin: "center" } : undefined} />
      <motion.circle cx="32" cy="25" r="4.2" fill={p.mark}
        initial={anim ? { opacity: 0, y: -4 } : false} animate={anim ? { opacity: 1, y: 0 } : undefined}
        transition={{ delay: 0.4, duration: 0.4, ease: EASE }} />
      <motion.line x1="26.5" y1="33.5" x2="20" y2="28" stroke={p.mark} strokeWidth="4.2" strokeLinecap="round"
        initial={anim ? { opacity: 0, pathLength: 0 } : false} animate={anim ? { opacity: 1, pathLength: 1 } : undefined}
        transition={{ delay: 0.55, duration: 0.35, ease: EASE }} />
      <motion.line x1="37.5" y1="33.5" x2="44" y2="28" stroke={p.mark} strokeWidth="4.2" strokeLinecap="round"
        initial={anim ? { opacity: 0, pathLength: 0 } : false} animate={anim ? { opacity: 1, pathLength: 1 } : undefined}
        transition={{ delay: 0.62, duration: 0.35, ease: EASE }} />
      <motion.rect x="26.5" y="33" width="11" height="12" rx="3" fill={p.mark}
        initial={anim ? { opacity: 0, y: 4 } : false} animate={anim ? { opacity: 1, y: 0 } : undefined}
        transition={{ delay: 0.6, duration: 0.4, ease: EASE }} />
      <motion.path d="M32 4 60 32 32 60 4 32Z" stroke={p.mark} strokeWidth="4.5" fill="none"
        initial={anim ? { opacity: 0, pathLength: 0, rotate: -45 } : false}
        animate={anim ? { opacity: 1, pathLength: 1, rotate: 0 } : undefined}
        transition={{ delay: 0.05, duration: 0.8, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "50%", originY: "50%", transformOrigin: "center" } : undefined} />
      <motion.rect width="3" height="3" rx="0.8" fill={variant === "mono" || variant === "onGold" ? p.mark : p.green} x="12.5" y="26" transform="rotate(45 14 27.5)"
        initial={anim ? { opacity: 0 } : false} animate={anim ? { opacity: 1 } : undefined} transition={{ delay: 0.9, duration: 0.3 }} />
      <motion.rect width="3" height="3" rx="0.8" fill={variant === "mono" || variant === "onGold" ? p.mark : p.red} x="48.5" y="26" transform="rotate(45 50 27.5)"
        initial={anim ? { opacity: 0 } : false} animate={anim ? { opacity: 1 } : undefined} transition={{ delay: 0.95, duration: 0.3 }} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export function LogoMark({
  size = 36,
  variant = "color",
  animated = false,
  concept = 1,
  className,
}: {
  size?: number;
  variant?: LogoVariant;
  animated?: boolean;
  concept?: LogoConcept;
  className?: string;
}) {
  if (concept === 2) return <TaSunHandMark size={size} variant={variant} animated={animated} className={className} />;
  if (concept === 3) return <DiamondGateMark size={size} variant={variant} animated={animated} className={className} />;
  return <RisingBeamMark size={size} variant={variant} animated={animated} className={className} />;
}

/** Horizontal lockup: mark + TATARI wordmark + ታታሪ line. */
export function LogoFull({
  size = 34,
  variant = "color",
  animated = false,
  concept = 1,
  className,
  wordmarkClassName,
}: {
  size?: number;
  variant?: LogoVariant;
  animated?: boolean;
  concept?: LogoConcept;
  className?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} variant={variant} animated={animated} concept={concept} />
      <span className="flex flex-col leading-none">
        <span className={cn("font-display text-lg font-bold tracking-[0.14em]", wordmarkClassName)}>TATARI</span>
        <span className="mt-0.5 font-ethiopic text-[11px] text-gold" lang="am" translate="no">
          ታታሪ
        </span>
      </span>
    </span>
  );
}

/** Stacked lockup: mark above centered wordmark. */
export function LogoStacked({
  size = 56,
  variant = "color",
  animated = false,
  concept = 1,
  className,
}: {
  size?: number;
  variant?: LogoVariant;
  animated?: boolean;
  concept?: LogoConcept;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex flex-col items-center gap-3", className)}>
      <LogoMark size={size} variant={variant} animated={animated} concept={concept} />
      <span className="flex flex-col items-center leading-none">
        <span className="font-display text-2xl font-bold tracking-[0.22em]">TATARI</span>
        <span className="mt-1.5 font-ethiopic text-sm text-gold" lang="am" translate="no">
          ታታሪ
        </span>
      </span>
    </span>
  );
}

/** Wordmark only — custom letter-spacing, no icon. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex flex-col leading-none", className)}>
      <span className="font-display text-xl font-bold tracking-[0.18em]">TATARI</span>
      <span className="mt-1 font-ethiopic text-xs text-gold" lang="am" translate="no">
        ታታሪ
      </span>
    </span>
  );
}
