"use client";

/**
 * Device quality tiers for the cinematic hero.
 * auto = detect from hardware; explicit overrides come from Super Admin
 * (motion_quality setting) via the ExperienceConfig.
 */

export type MotionTier = "high" | "medium" | "low";

export function resolveTier(quality: "auto" | "high" | "medium" | "low"): MotionTier {
  if (quality !== "auto") return quality;
  if (typeof window === "undefined") return "low";
  try {
    // QA override: ?motion=high|medium|low forces a tier for testing.
    const override = new URLSearchParams(window.location.search).get("motion");
    if (override === "high" || override === "medium" || override === "low") return override;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const nav = navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string; downlink?: number };
      deviceMemory?: number;
    };
    const conn = nav.connection;
    if (reduced || conn?.saveData || /(^|\-)2g$/.test(conn?.effectiveType ?? "")) return "low";
    if (window.matchMedia("(pointer: coarse)").matches) {
      // Phones: medium on decent hardware, low otherwise.
      const cores = navigator.hardwareConcurrency ?? 4;
      return cores >= 6 ? "medium" : "low";
    }
    const cores = navigator.hardwareConcurrency ?? 4;
    const mem = nav.deviceMemory ?? 4;
    const slowDownlink = typeof conn?.downlink === "number" && conn.downlink < 1.5;
    if (cores >= 8 && mem >= 8 && !slowDownlink) return "high";
    if (cores >= 4 && mem >= 4) return "medium";
    return "low";
  } catch {
    return "low";
  }
}
