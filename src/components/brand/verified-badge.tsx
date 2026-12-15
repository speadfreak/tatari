"use client";

/**
 * Tatari Verified — diamond-frame trust mark, Lalibela-inspired.
 *
 * A nested double lozenge (the Lalibela lattice motif) framing a bold
 * verification check. Original geometry on a 64-unit grid; strokes sized
 * so the mark stays crisp at 16 px. Mono-safe, theme-aware.
 *
 * Designed & developed by Joseph James.
 */

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type VerifiedVariant = "color" | "mono" | "onGold";

function palette(variant: VerifiedVariant) {
  if (variant === "mono") return { frame: "currentColor", inner: "currentColor", check: "currentColor" };
  if (variant === "onGold") return { frame: "#171105", inner: "#171105", check: "#171105" };
  return { frame: "var(--ink)", inner: "var(--gold)", check: "var(--ink)" };
}

export function VerifiedBadge({
  size = 22,
  variant = "color",
  animated = false,
  className,
  title,
}: {
  size?: number;
  variant?: VerifiedVariant;
  animated?: boolean;
  className?: string;
  title?: string;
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
      className={cn("shrink-0 tatari-verified", className)}
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
    >
      {title ? <title>{title}</title> : null}
      {/* outer Lalibela lozenge */}
      <motion.path
        d="M32 5L59 32 32 59 5 32Z"
        stroke={p.frame}
        strokeWidth="3.4"
        strokeLinejoin="miter"
        fill="none"
        initial={anim ? { opacity: 0, pathLength: 0 } : false}
        animate={anim ? { opacity: 1, pathLength: 1 } : undefined}
        transition={{ delay: 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      />
      {/* inner gold lozenge */}
      <motion.path
        d="M32 13L51 32 32 51 13 32Z"
        stroke={p.inner}
        strokeWidth="2.2"
        fill="none"
        initial={anim ? { opacity: 0, scale: 0.7 } : false}
        animate={anim ? { opacity: 1, scale: 1 } : undefined}
        transition={{ delay: 0.35, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        style={anim ? { transformBox: "fill-box", originX: "50%", originY: "50%", transformOrigin: "center" } : undefined}
      />
      {/* the verification check */}
      <motion.path
        d="M23.5 32.5L29.5 38.5L41 26.5"
        stroke={p.check}
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        initial={anim ? { opacity: 0, pathLength: 0 } : false}
        animate={anim ? { opacity: 1, pathLength: 1 } : undefined}
        transition={{ delay: 0.55, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
}
