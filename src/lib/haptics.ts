"use client";

/**
 * Haptic feedback — gentle navigator.vibrate pulses on key actions.
 * Stored preference (localStorage tatari_haptics, default ON where
 * supported) and a no-op everywhere vibration is unavailable.
 */

const KEY = "tatari_haptics";

function enabled(): boolean {
  if (typeof window === "undefined") return false;
  if (!("vibrate" in navigator)) return false;
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setHaptics(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* private mode */
  }
}

export function hapticsSupported(): boolean {
  return typeof window !== "undefined" && "vibrate" in navigator;
}

export function haptic(kind: "tap" | "success" | "warn" = "tap") {
  if (!enabled()) return;
  try {
    if (kind === "tap") navigator.vibrate?.(12);
    else if (kind === "success") navigator.vibrate?.([18, 60, 24]);
    else navigator.vibrate?.([40, 80, 40]);
  } catch {
    /* never crash on haptics */
  }
}
