"use client";

/**
 * TATARI brand system — code-first logo kit, v3 "Solar Orbit".
 *
 * Per the 2026-12 complete identity brief, the mark is a fully original,
 * geometrically constructed emblem (hand-authored on a 64-unit grid):
 *
 *   - The T monogram   — a monumental chamfered crossbar over a bold stem;
 *                        instantly readable at 16 px, architectural, flat.
 *   - The rising sun   — a half-disc sitting on the crossbar (the horizon)
 *                        crowned by five geometric rays: opportunity, hope,
 *                        new beginnings.
 *   - The orbital ring — a refined ellipse wrapping the stem with a single
 *                        Lalibela-diamond node: the interconnected
 *                        marketplace (workers · businesses · customers).
 *                        Subordinate to the monogram by design.
 *   - The tibeb base   — three green/gold/red ticks under the stem, the
 *                        Ethiopian weaving (ትዕበት/tibeb) border motif —
 *                        national identity without a flag.
 *
 * The wordmark is real vector lettering extracted from the self-hosted
 * fonts (Space Grotesk 700 for TATARI, Noto Sans Ethiopic 700 for ታታሪ —
 * see scripts/build-wordmark.py), so the lockup never depends on a font
 * being installed.
 *
 * One-color readable (mono), gold-safe (onGold), theme-aware (color).
 * Every asset — favicon, PWA icons, splash, OG image, static SVGs — is
 * regenerated from this geometry by scripts/static-brand-svgs.mjs and
 * scripts/generate-icons.mjs.
 *
 * Reveal animation: sun rises, rays stagger in, the orbit draws itself,
 * the node pops, the wordmark fades — runs once, skipped entirely under
 * prefers-reduced-motion.
 *
 * Designed & developed by Joseph James.
 */

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import { TATARI_WORDMARK, TATARI_WORDMARK_AM } from "./wordmark-paths";

export type LogoVariant = "color" | "mono" | "onGold";

const EASE = [0.16, 1, 0.3, 1] as const;

function palette(variant: LogoVariant) {
  if (variant === "mono")
    return { mark: "currentColor", gold: "currentColor", green: "currentColor", red: "currentColor" };
  if (variant === "onGold")
    return { mark: "#171105", gold: "#171105", green: "#171105", red: "#171105" };
  // color — theme-aware: ink/gold from design tokens; fixed brand accents
  // for the tibeb ticks (Ethiopian Green / tibeb red — brief §4 palette).
  return { mark: "var(--ink)", gold: "var(--gold)", green: "#087A49", red: "#C23F27" };
}

/* ------------------------------------------------------------------ */
/* Geometry — 64-unit grid, 0.5-step snapping                          */
/* ------------------------------------------------------------------ */

const SUN_D = "M25.5 20.5A6.5 6.5 0 0 1 38.5 20.5Z";
const CROSSBAR_D = "M11 20.5H53V24.6L50.6 27H13.4L11 24.6Z";
const STEM = { x: 28.5, y: 27, w: 7, h: 22 };
const RAY_ANGLES = [0, -34, 34, -68, 68];
const ORBIT = { cx: 32, cy: 38, rx: 14, ry: 4.8, tilt: -14 };
const ORBIT_FRONT_D = "M18 38A14 4.8 0 0 0 46 38";
/* diamond node on the orbit (θ=48°, tilt −14°) — precomputed */
const NODE_D = "M41.95 37.3L43.85 39.2L41.95 41.1L40.05 39.2Z";
const TICKS = [
  { x: 26.3, key: "green" as const },
  { x: 30.4, key: "gold" as const },
  { x: 34.5, key: "red" as const },
];
const TICK = { w: 3.2, h: 2.6, y: 51 };

/* ------------------------------------------------------------------ */
/* The mark                                                            */
/* ------------------------------------------------------------------ */

export function SolarOrbitMark({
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
      {/* orbital ring — back half passes behind the monogram */}
      <motion.g
        transform={`rotate(${ORBIT.tilt} ${ORBIT.cx} ${ORBIT.cy})`}
        initial={anim ? { opacity: 0 } : false}
        animate={anim ? { opacity: 1 } : undefined}
        transition={{ delay: 0.5, duration: 0.5, ease: EASE }}
      >
        <ellipse
          cx={ORBIT.cx}
          cy={ORBIT.cy}
          rx={ORBIT.rx}
          ry={ORBIT.ry}
          stroke={p.gold}
          strokeWidth="1.5"
          strokeOpacity="0.45"
        />
      </motion.g>

      {/* rising sun */}
      <motion.path
        d={SUN_D}
        fill={p.gold}
        initial={anim ? { opacity: 0, y: 2.5 } : false}
        animate={anim ? { opacity: 1, y: 0 } : undefined}
        transition={{ delay: 0.05, duration: 0.45, ease: EASE }}
      />
      {/* five rays — geometrically consistent fan around the sun centre */}
      {RAY_ANGLES.map((angle, i) => (
        <motion.rect
          key={angle}
          x={31 - 1.5}
          y={7.4}
          width={3}
          height={3.8}
          fill={p.gold}
          transform={angle ? `rotate(${angle} 32 20.5)` : undefined}
          initial={anim ? { opacity: 0, scale: 0.3 } : false}
          animate={anim ? { opacity: 1, scale: 1 } : undefined}
          transition={{ delay: 0.28 + i * 0.07, duration: 0.32, ease: EASE }}
          style={
            anim
              ? { transformBox: "fill-box", originY: "100%", transformOrigin: "center bottom" }
              : undefined
          }
        />
      ))}

      {/* the T monogram — crossbar (horizon) + stem */}
      <motion.path
        d={CROSSBAR_D}
        fill={p.mark}
        initial={anim ? { opacity: 0, y: 2 } : false}
        animate={anim ? { opacity: 1, y: 0 } : undefined}
        transition={{ delay: 0.12, duration: 0.45, ease: EASE }}
      />
      <motion.rect
        x={STEM.x}
        y={STEM.y}
        width={STEM.w}
        height={STEM.h}
        fill={p.mark}
        initial={anim ? { opacity: 0 } : false}
        animate={anim ? { opacity: 1 } : undefined}
        transition={{ delay: 0.2, duration: 0.4, ease: EASE }}
      />

      {/* tibeb base — green / gold / red foundation ticks */}
      {TICKS.map((t, i) => (
        <motion.rect
          key={t.key}
          x={t.x}
          y={TICK.y}
          width={TICK.w}
          height={TICK.h}
          fill={p[t.key]}
          initial={anim ? { opacity: 0, scaleX: 0 } : false}
          animate={anim ? { opacity: 1, scaleX: 1 } : undefined}
          transition={{ delay: 0.8 + i * 0.1, duration: 0.35, ease: EASE }}
          style={
            anim
              ? { transformBox: "fill-box", originX: "0%", transformOrigin: "left center" }
              : undefined
          }
        />
      ))}

      {/* orbital ring — front half wraps in front of the stem */}
      <g transform={`rotate(${ORBIT.tilt} ${ORBIT.cx} ${ORBIT.cy})`}>
        <motion.path
          d={ORBIT_FRONT_D}
          stroke={p.gold}
          strokeWidth="1.5"
          strokeOpacity="0.95"
          initial={anim ? { pathLength: 0, opacity: 0 } : false}
          animate={anim ? { pathLength: 1, opacity: 1 } : undefined}
          transition={{ delay: 0.55, duration: 0.7, ease: EASE }}
        />
        {/* marketplace node — the Lalibela diamond on the orbit */}
        <motion.path
          d={NODE_D}
          fill={p.gold}
          initial={anim ? { opacity: 0, scale: 0 } : false}
          animate={anim ? { opacity: 1, scale: 1 } : undefined}
          transition={{ delay: 1.1, duration: 0.35, ease: EASE }}
          style={
            anim
              ? { transformBox: "fill-box", transformOrigin: "center" }
              : undefined
          }
        />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Wordmarks                                                           */
/* ------------------------------------------------------------------ */

/** Latin TATARI lettering — real vector paths, no font dependency. */
export function WordmarkLatin({
  height = 14,
  className,
  animated = false,
}: {
  height?: number;
  className?: string;
  animated?: boolean;
}) {
  const reduce = useReducedMotion();
  const anim = animated && !reduce;
  const width = (TATARI_WORDMARK.w / TATARI_WORDMARK.h) * height;
  return (
    <motion.svg
      viewBox={`0 0 ${TATARI_WORDMARK.w} ${TATARI_WORDMARK.h}`}
      width={width}
      height={height}
      fill="currentColor"
      className={cn("block shrink-0", className)}
      aria-hidden="true"
      initial={anim ? { opacity: 0, y: 4 } : false}
      animate={anim ? { opacity: 1, y: 0 } : undefined}
      transition={{ delay: 0.9, duration: 0.5, ease: EASE }}
    >
      <path d={TATARI_WORDMARK.d} />
    </motion.svg>
  );
}

/** ታታሪ secondary wordmark — themed Ethiopic line. */
function WordmarkAm({
  size = 11,
  className,
  animated = false,
}: {
  size?: number;
  className?: string;
  animated?: boolean;
}) {
  const reduce = useReducedMotion();
  const anim = animated && !reduce;
  return (
    <motion.span
      className={cn("font-ethiopic text-gold", className)}
      style={{ fontSize: size, lineHeight: 1 }}
      lang="am"
      translate="no"
      initial={anim ? { opacity: 0 } : false}
      animate={anim ? { opacity: 1 } : undefined}
      transition={{ delay: 1.05, duration: 0.5, ease: EASE }}
    >
      ታታሪ
    </motion.span>
  );
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export function LogoMark({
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
  return <SolarOrbitMark size={size} variant={variant} animated={animated} className={className} />;
}

/** Horizontal lockup: mark + TATARI lettering + ታታሪ line. */
export function LogoFull({
  size = 34,
  variant = "color",
  animated = false,
  className,
  wordmarkClassName,
}: {
  size?: number;
  variant?: LogoVariant;
  animated?: boolean;
  className?: string;
  wordmarkClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} variant={variant} animated={animated} />
      <span className="flex flex-col items-start leading-none">
        <WordmarkLatin
          height={size * 0.3}
          animated={animated}
          className={cn("text-current", wordmarkClassName)}
        />
        <WordmarkAm size={size * 0.25} animated={animated} className="mt-[0.35em]" />
      </span>
    </span>
  );
}

/** Stacked lockup: mark above centered wordmark. */
export function LogoStacked({
  size = 56,
  variant = "color",
  animated = false,
  className,
}: {
  size?: number;
  variant?: LogoVariant;
  animated?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex flex-col items-center gap-3", className)}>
      <LogoMark size={size} variant={variant} animated={animated} />
      <span className="flex flex-col items-center leading-none">
        <WordmarkLatin height={size * 0.26} animated={animated} />
        <WordmarkAm size={size * 0.22} animated={animated} className="mt-[0.5em]" />
      </span>
    </span>
  );
}

/** Wordmark only — vector lettering, no icon. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex flex-col items-start leading-none", className)}>
      <WordmarkLatin height={16} />
      <WordmarkAm size={11} className="mt-1" />
    </span>
  );
}
