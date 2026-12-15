"use client";

/**
 * TATARI brand system — code-first logo kit, v2 "Forged Girder" refinement.
 *
 * The v1 "Rising Beam" concept (rounded pills + plain half-disc + two tibeb
 * dots) was refined into three premium girder variants on the same idea —
 * a steel beam T with a rising sun — per the 2026-12 brand upgrade brief:
 *
 *   4. Girder Sunrise  — RECOMMENDED / shipped default
 *   5. Crested Girder  — alternate
 *   6. Twin Flange     — alternate
 *
 * What changed in v2 (brief, 2026-12):
 *   - The T is a real steel girder: chamfered crossbar ends, a bolder web
 *     and a chamfered base flange under the stem (no more rounded pills).
 *   - The sun is a stepped half-disc (two tiers, Lalibela-step profile)
 *     crowned by 5 short rays that stay legible at 16 px.
 *   - The two floating tibeb dots are replaced by a thin green/gold/red
 *     foundation stripe under the base flange.
 *   - A diamond-frame (Lalibela-inspired) VerifiedBadge joins the kit.
 *
 * All geometry is original, hand-authored on a 64-unit grid (0.5 steps),
 * no thin hairlines, one-color readable, no baked-in effects.
 *
 * Concepts 1-3 (v1 marks) are kept as comparison/alternates.
 *
 * Designed & developed by Joseph James.
 */

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type LogoVariant = "color" | "mono" | "onGold";
export type LogoConcept = 1 | 2 | 3 | 4 | 5 | 6;

const EASE = [0.16, 1, 0.3, 1] as const;

function palette(variant: LogoVariant) {
  if (variant === "mono") return { mark: "currentColor", gold: "currentColor", green: "currentColor", red: "currentColor", sunFill: false };
  if (variant === "onGold") return { mark: "#171105", gold: "#171105", green: "#171105", red: "#171105", sunFill: false };
  // color — adapts to theme via design tokens
  return { mark: "var(--ink)", gold: "var(--gold)", green: "var(--green)", red: "var(--red)", sunFill: true };
}

/* ------------------------------------------------------------------ */
/* Shared v2 helpers                                                   */
/* ------------------------------------------------------------------ */

/** One short sun ray — a chunky rect fanned around the sun centre. */
function Ray({
  cx,
  cy,
  y,
  w = 3,
  h = 4,
  angle = 0,
  fill,
  anim,
  delay,
}: {
  cx: number;
  cy: number;
  y: number;
  w?: number;
  h?: number;
  angle?: number;
  fill: string;
  anim: boolean;
  delay: number;
}) {
  return (
    <motion.rect
      x={cx - w / 2}
      y={y}
      width={w}
      height={h}
      fill={fill}
      transform={angle ? `rotate(${angle} ${cx} ${cy})` : undefined}
      initial={anim ? { opacity: 0, scale: 0.4 } : false}
      animate={anim ? { opacity: 1, scale: 1 } : undefined}
      transition={{ delay, duration: 0.3, ease: EASE }}
      style={anim ? { transformBox: "fill-box", originX: "50%", originY: "100%", transformOrigin: "center bottom" } : undefined}
    />
  );
}

/** Thin green/gold/red foundation stripe under the base. */
function FoundationStripe({
  y,
  x1,
  x2,
  h = 2,
  p,
  anim,
}: {
  y: number;
  x1: number;
  x2: number;
  h?: number;
  p: ReturnType<typeof palette>;
  anim: boolean;
}) {
  const w = x2 - x1;
  const goldW = w * 0.34;
  const sideW = (w - goldW) / 2;
  const goldX = x1 + sideW;
  const redX = goldX + goldW;
  const seg = (x: number, width: number, fill: string, delay: number) => (
    <motion.rect
      x={x}
      y={y}
      width={width}
      height={h}
      fill={fill}
      initial={anim ? { opacity: 0, scaleX: 0 } : false}
      animate={anim ? { opacity: 1, scaleX: 1 } : undefined}
      transition={{ delay, duration: 0.35, ease: EASE }}
      style={anim ? { transformBox: "fill-box", originX: "0%", transformOrigin: "left center" } : undefined}
    />
  );
  return (
    <g>
      {seg(x1, sideW, p.green, 0.82)}
      {seg(goldX, goldW, p.gold, 0.92)}
      {seg(redX, sideW, p.red, 1.02)}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Concept 4 — "Girder Sunrise" (RECOMMENDED, shipped default)         */
/* ------------------------------------------------------------------ */

export function GirderSunriseMark({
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
      {/* 5 short rays — fanned around the sun centre, chunky enough for 16 px */}
      <g>
        <Ray cx={32} cy={18} y={4.6} fill={p.gold} anim={anim} delay={0.5} />
        <Ray cx={32} cy={18} y={4.6} angle={-30} fill={p.gold} anim={anim} delay={0.58} />
        <Ray cx={32} cy={18} y={4.6} angle={30} fill={p.gold} anim={anim} delay={0.58} />
        <Ray cx={32} cy={18} y={4.6} angle={-60} fill={p.gold} anim={anim} delay={0.66} />
        <Ray cx={32} cy={18} y={4.6} angle={60} fill={p.gold} anim={anim} delay={0.66} />
      </g>
      {/* stepped half-disc rising from behind the girder */}
      <motion.path
        d="M22 22V18H25A7 7 0 0 1 39 18H42V22Z"
        fill={p.gold}
        className="logo-sun"
        initial={anim ? { opacity: 0, y: 10 } : false}
        animate={anim ? { opacity: 1, y: 0 } : undefined}
        transition={{ delay: 0.1, duration: 0.55, ease: EASE }}
      />
      {/* stem — the built column (web of the girder) */}
      <motion.rect
        x="27" y="24" width="10" height="25"
        fill={p.mark}
        initial={anim ? { opacity: 0, scaleY: 0 } : false}
        animate={anim ? { opacity: 1, scaleY: 1 } : undefined}
        transition={{ delay: 0.5, duration: 0.45, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originY: "0%", transformOrigin: "center top" } : undefined}
      />
      {/* crossbar — chamfered steel beam, the horizon */}
      <motion.path
        d="M10 22H54L57 25V31H10L7 28V25Z"
        fill={p.mark}
        initial={anim ? { opacity: 0, scaleX: 0 } : false}
        animate={anim ? { opacity: 1, scaleX: 1 } : undefined}
        transition={{ delay: 0.35, duration: 0.5, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "50%", transformOrigin: "center" } : undefined}
      />
      {/* base flange — chamfered foundation plate */}
      <motion.path
        d="M21.5 49H42.5L45 51.5V53.5L42.5 56H21.5L19 53.5V51.5Z"
        fill={p.mark}
        initial={anim ? { opacity: 0, scaleX: 0 } : false}
        animate={anim ? { opacity: 1, scaleX: 1 } : undefined}
        transition={{ delay: 0.68, duration: 0.4, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "50%", transformOrigin: "center" } : undefined}
      />
      {/* foundation stripe — green / gold / red under the base */}
      <FoundationStripe y={59} x1={10} x2={54} p={p} anim={anim} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Concept 5 — "Crested Girder" (alternate)                            */
/* ------------------------------------------------------------------ */

export function CrestedGirderMark({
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
      {/* taller ray fan crowning the beam */}
      <g>
        <Ray cx={32} cy={19} y={3.8} w={2.8} h={4.5} fill={p.gold} anim={anim} delay={0.5} />
        <Ray cx={32} cy={19} y={3.8} w={2.8} h={4.5} angle={-30} fill={p.gold} anim={anim} delay={0.58} />
        <Ray cx={32} cy={19} y={3.8} w={2.8} h={4.5} angle={30} fill={p.gold} anim={anim} delay={0.58} />
        <Ray cx={32} cy={19} y={3.8} w={2.8} h={4.5} angle={-60} fill={p.gold} anim={anim} delay={0.66} />
        <Ray cx={32} cy={19} y={3.8} w={2.8} h={4.5} angle={60} fill={p.gold} anim={anim} delay={0.66} />
      </g>
      {/* stepped sun cresting the beam */}
      <motion.path
        d="M22 23V19H24.5A7.5 7.5 0 0 1 39.5 19H42V23Z"
        fill={p.gold}
        className="logo-sun"
        initial={anim ? { opacity: 0, y: 10 } : false}
        animate={anim ? { opacity: 1, y: 0 } : undefined}
        transition={{ delay: 0.1, duration: 0.55, ease: EASE }}
      />
      {/* wide web */}
      <motion.rect
        x="26" y="25" width="12" height="25"
        fill={p.mark}
        initial={anim ? { opacity: 0, scaleY: 0 } : false}
        animate={anim ? { opacity: 1, scaleY: 1 } : undefined}
        transition={{ delay: 0.5, duration: 0.45, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originY: "0%", transformOrigin: "center top" } : undefined}
      />
      {/* chamfered beam */}
      <motion.path
        d="M15.5 23H48.5L52 26.5V32H12V26.5Z"
        fill={p.mark}
        initial={anim ? { opacity: 0, scaleX: 0 } : false}
        animate={anim ? { opacity: 1, scaleX: 1 } : undefined}
        transition={{ delay: 0.35, duration: 0.5, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "50%", transformOrigin: "center" } : undefined}
      />
      {/* flared base plate — 45° bevels */}
      <motion.path
        d="M21 50H43L46 54L43 57H21L18 54Z"
        fill={p.mark}
        initial={anim ? { opacity: 0, scaleX: 0 } : false}
        animate={anim ? { opacity: 1, scaleX: 1 } : undefined}
        transition={{ delay: 0.68, duration: 0.4, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "50%", transformOrigin: "center" } : undefined}
      />
      <FoundationStripe y={60} x1={14} x2={50} p={p} anim={anim} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Concept 6 — "Twin Flange" (alternate)                               */
/* ------------------------------------------------------------------ */

export function TwinFlangeMark({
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
      {/* compact ray fan above the sun */}
      <g>
        <Ray cx={32} cy={16} y={1.8} w={2.4} h={3.6} fill={p.gold} anim={anim} delay={0.5} />
        <Ray cx={32} cy={16} y={1.8} w={2.4} h={3.6} angle={-30} fill={p.gold} anim={anim} delay={0.58} />
        <Ray cx={32} cy={16} y={1.8} w={2.4} h={3.6} angle={30} fill={p.gold} anim={anim} delay={0.58} />
        <Ray cx={32} cy={16} y={1.8} w={2.4} h={3.6} angle={-60} fill={p.gold} anim={anim} delay={0.66} />
        <Ray cx={32} cy={16} y={1.8} w={2.4} h={3.6} angle={60} fill={p.gold} anim={anim} delay={0.66} />
      </g>
      {/* stepped sun rising behind the top flange */}
      <motion.path
        d="M23 20V16H25A7 7 0 0 1 39 16H41V20Z"
        fill={p.gold}
        className="logo-sun"
        initial={anim ? { opacity: 0, y: 10 } : false}
        animate={anim ? { opacity: 1, y: 0 } : undefined}
        transition={{ delay: 0.1, duration: 0.55, ease: EASE }}
      />
      {/* web between the two flanges */}
      <motion.rect
        x="28" y="27" width="8" height="17"
        fill={p.mark}
        initial={anim ? { opacity: 0, scaleY: 0 } : false}
        animate={anim ? { opacity: 1, scaleY: 1 } : undefined}
        transition={{ delay: 0.5, duration: 0.45, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originY: "0%", transformOrigin: "center top" } : undefined}
      />
      {/* top flange — chamfered I-beam head */}
      <motion.path
        d="M11.5 20H52.5L55 22.5V24.5L52.5 27H11.5L9 24.5V22.5Z"
        fill={p.mark}
        initial={anim ? { opacity: 0, scaleX: 0 } : false}
        animate={anim ? { opacity: 1, scaleX: 1 } : undefined}
        transition={{ delay: 0.35, duration: 0.5, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "50%", transformOrigin: "center" } : undefined}
      />
      {/* bottom flange — the T foot */}
      <motion.path
        d="M17.5 44H46.5L49 46.5V48.5L46.5 51H17.5L15 48.5V46.5Z"
        fill={p.mark}
        initial={anim ? { opacity: 0, scaleX: 0 } : false}
        animate={anim ? { opacity: 1, scaleX: 1 } : undefined}
        transition={{ delay: 0.68, duration: 0.4, ease: EASE }}
        style={anim ? { transformBox: "fill-box", originX: "50%", transformOrigin: "center" } : undefined}
      />
      <FoundationStripe y={54} x1={15} x2={49} p={p} anim={anim} />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Concept 1 — "Rising Beam" (v1 original — comparison/alternate)      */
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
  concept = 4,
  className,
}: {
  size?: number;
  variant?: LogoVariant;
  animated?: boolean;
  concept?: LogoConcept;
  className?: string;
}) {
  if (concept === 1) return <RisingBeamMark size={size} variant={variant} animated={animated} className={className} />;
  if (concept === 2) return <TaSunHandMark size={size} variant={variant} animated={animated} className={className} />;
  if (concept === 3) return <DiamondGateMark size={size} variant={variant} animated={animated} className={className} />;
  if (concept === 5) return <CrestedGirderMark size={size} variant={variant} animated={animated} className={className} />;
  if (concept === 6) return <TwinFlangeMark size={size} variant={variant} animated={animated} className={className} />;
  return <GirderSunriseMark size={size} variant={variant} animated={animated} className={className} />;
}

/** Horizontal lockup: mark + TATARI wordmark + ታታሪ line. */
export function LogoFull({
  size = 34,
  variant = "color",
  animated = false,
  concept = 4,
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
  concept = 4,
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
