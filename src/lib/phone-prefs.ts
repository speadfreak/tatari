"use client";

/**
 * Client preference store for the phone experience — Lite mode, one-handed
 * mode, haptics. Persisted in localStorage, applied to <html> as classes,
 * and mirrored on a custom event so components can react live.
 */
import * as React from "react";
import { setHaptics } from "@/lib/haptics";

export type PhonePrefs = {
  lite: boolean;
  oneHand: boolean;
  haptics: boolean;
};

const KEY = "tatari_phone_prefs";
const DEFAULT: PhonePrefs = { lite: false, oneHand: false, haptics: true };

function apply(prefs: PhonePrefs) {
  const root = document.documentElement;
  root.classList.toggle("lite", prefs.lite);
  root.classList.toggle("one-hand", prefs.oneHand);
  window.dispatchEvent(new CustomEvent("tatari:prefs", { detail: prefs }));
}

export function readPrefs(): PhonePrefs {
  if (typeof window === "undefined") return DEFAULT;
  try {
    return { ...DEFAULT, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<PhonePrefs>) };
  } catch {
    return DEFAULT;
  }
}

export function writePrefs(prefs: PhonePrefs) {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* private mode */
  }
  setHaptics(prefs.haptics);
  apply(prefs);
}

/** React state hook bound to the store. */
export function usePhonePrefs(): [PhonePrefs, (patch: Partial<PhonePrefs>) => void] {
  const [prefs, setPrefs] = React.useState<PhonePrefs>(DEFAULT);
  React.useEffect(() => {
    setPrefs(readPrefs());
    const sync = () => setPrefs(readPrefs());
    window.addEventListener("tatari:prefs-read", sync);
    return () => window.removeEventListener("tatari:prefs-read", sync);
  }, []);
  const update = React.useCallback((patch: Partial<PhonePrefs>) => {
    const next = { ...readPrefs(), ...patch };
    writePrefs(next);
    setPrefs(next);
  }, []);
  return [prefs, update];
}
