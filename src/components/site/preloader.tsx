"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { useT, useLocale } from "@/lib/i18n";
import { LogoMark } from "@/components/brand/logo";
import { useTheme } from "@/components/site/providers";

/* ============================================================
   TATARI cinematic preloader.

   A short brand moment that does real work:
   - progress is tied to REAL signals: fonts loaded, window load,
     and the hero mounting — never a fake timer
   - minimum display 1.4s (never flashes), force-dismiss 3.5s
   - shown once per session (sessionStorage), home page only
   - auto-reduced for prefers-reduced-motion (simple 400ms fade),
     Save-Data and slow connections (skipped entirely)
   - scroll is locked while visible and Lenis is paused via events
   - focus moves to the Skip button and is restored on exit
   - page content is fully server-rendered underneath; the overlay
     adds no layout shift and never blocks LCP beyond the cap
   - pure-CSS fail-safe: even if JS dies, the overlay fades out
     (see .tatari-preloader keyframes in globals.css)
   ============================================================ */

export const PRELOADER_STORAGE_KEY = "tatari_preloader_v1";

export const preloaderConfig = {
  minDisplayMs: 1400,
  maxMs: 3500,
  exitMs: 760,
} as const;

export type PreloaderMode = "full" | "simple" | null;

/** Client-only decision on whether/how the preloader should run this visit. */
export function resolvePreloaderMode(enabled: boolean): PreloaderMode {
  if (!enabled || typeof window === "undefined") return null;
  try {
    if (sessionStorage.getItem(PRELOADER_STORAGE_KEY)) return null;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } })
      .connection;
    if (conn?.saveData || /(^|\-)2g$/.test(conn?.effectiveType ?? "")) {
      // Slow connection: skip instantly, never waste the user's data.
      sessionStorage.setItem(PRELOADER_STORAGE_KEY, "skip");
      return null;
    }
    sessionStorage.setItem(PRELOADER_STORAGE_KEY, "shown");
    return reduced ? "simple" : "full";
  } catch {
    return null;
  }
}

/* Ge'ez numerals — 1..100 for the Amharic percentage counter. Ge'ez has no
   zero glyph, so 0 falls back to the Latin "0" (honest and readable). */
const GEZ_UNITS = ["", "፩", "፪", "፫", "፬", "፭", "፮", "፯", "፰", "፱"];
const GEZ_TENS = ["", "፲", "፳", "፴", "፵", "፶", "፷", "፸", "፹", "፺"];
function toGeez(n: number): string {
  const clamped = Math.max(0, Math.min(100, Math.round(n)));
  if (clamped === 0) return "0";
  if (clamped === 100) return "፻";
  return (GEZ_TENS[Math.floor(clamped / 10)] + GEZ_UNITS[clamped % 10]) || "0";
}

/** Progress signals: fonts + window load + hero mount → honest %. */
type Signals = { fonts: boolean; window: boolean; hero: boolean };
const signalProgress = (s: Signals) => (s.fonts ? 45 : 20) + (s.window ? 30 : 0) + (s.hero ? 25 : 0);

export function Preloader({
  mode,
  onComplete,
}: {
  mode: PreloaderMode;
  onComplete: () => void;
}) {
  const t = useT();
  const { locale } = useLocale();
  const isAm = locale === "am";
  const { theme } = useTheme();
  /* Theme-aware curtain: the preloader is a brand moment, not a theme
     violation — light users get the warm-paper curtain instead of a dark
     flash (part of the site-wide "switching theme changes everything" fix). */
  const isLight = theme === "light";
  const curtain = isLight ? "bg-[#F7F3EA]" : "bg-[#0B0D0C]";

  /* State machine: mounted → in → out → gone.
     `mode` flips from null to "full"/"simple" in the parent's layout effect
     right after hydration — rendering is derived from it, never cached. */
  const [exiting, setExiting] = React.useState(false);
  const [gone, setGone] = React.useState(false);
  const [target, setTarget] = React.useState(20);
  const displayRef = React.useRef(0);
  const [display, setDisplay] = React.useState(0);
  const doneRef = React.useRef(false);

  const finish = React.useCallback(() => {
    if (doneRef.current || !mode) return;
    doneRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      setGone(true);
      onComplete();
    }, mode === "simple" ? 420 : preloaderConfig.exitMs);
  }, [mode, onComplete]);

  /* Real progress signals */
  React.useEffect(() => {
    if (!mode) return;
    const signals: Signals = { fonts: false, window: false, hero: false };
    const mark = (k: keyof Signals) => () => {
      signals[k] = true;
      setTarget(signalProgress(signals));
    };
    const offLoad = mark("window");
    const offHero = mark("hero");

    if (document.fonts?.ready) document.fonts.ready.then(mark("fonts"), mark("fonts"));
    else signals.fonts = true;
    if (document.readyState === "complete") signals.window = true;
    else window.addEventListener("load", offLoad, { once: true });
    // The hero may have mounted before us (effect order) — honour its flag.
    if ((window as unknown as { __tatariHeroReady?: boolean }).__tatariHeroReady) signals.hero = true;
    else window.addEventListener("tatari:hero-ready", offHero, { once: true });
    setTarget(signalProgress(signals));

    const failSafe = window.setTimeout(finish, preloaderConfig.maxMs);
    return () => {
      window.removeEventListener("load", offLoad);
      window.removeEventListener("tatari:hero-ready", offHero);
      window.clearTimeout(failSafe);
    };
  }, [mode, finish]);

  /* Smoothed counter easing toward the real target (transform-free, cheap) */
  React.useEffect(() => {
    if (!mode) return;
    let raf = 0;
    const tick = () => {
      const d = displayRef.current;
      const next = target - d < 0.5 ? target : d + (target - d) * 0.08;
      displayRef.current = next;
      setDisplay(next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, target]);

  /* Minimum display time, then auto-finish once the page signals are in */
  React.useEffect(() => {
    if (!mode) return;
    const startedAt = performance.now();
    let raf = 0;
    const check = () => {
      const elapsed = performance.now() - startedAt;
      if (elapsed >= preloaderConfig.minDisplayMs && displayRef.current >= 99) finish();
      else if (!doneRef.current) raf = requestAnimationFrame(check);
    };
    raf = requestAnimationFrame(check);
    return () => cancelAnimationFrame(raf);
  }, [mode, finish]);

  /* Scroll lock + Lenis pause + focus management */
  React.useEffect(() => {
    if (!mode || gone) return;
    document.documentElement.classList.add("preloader-lock");
    window.dispatchEvent(new CustomEvent("tatari:scroll-lock"));
    const skipBtn = document.getElementById("tatari-preloader-skip");
    skipBtn?.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "Tab") {
        // Single focusable element — keep focus on the skip button.
        e.preventDefault();
        skipBtn?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.classList.remove("preloader-lock");
      window.dispatchEvent(new CustomEvent("tatari:scroll-unlock"));
      document.removeEventListener("keydown", onKey);
    };
  }, [mode, gone, finish]);

  /* Restore focus to the page after exit */
  React.useEffect(() => {
    if (!gone || !mode) return;
    document.querySelector<HTMLElement>("[data-hero-title]")?.focus({ preventScroll: true });
  }, [gone, mode]);

  if (!mode || gone) return null;

  const pct = Math.round(display);
  const counter = isAm ? `${toGeez(pct)}%` : `${pct}%`;

  if (mode === "simple") {
    // Reduced motion: a calm 400ms branded fade — no sequence.
    return (
      <div
        className={`tatari-preloader tatari-preloader-simple fixed inset-0 z-[100] grid place-items-center ${curtain}`}
        role="dialog"
        aria-modal="true"
        aria-label={t("preloader.aria")}
      >
        <div className="flex flex-col items-center gap-3">
          <LogoMark size={64} className="opacity-90" />
          <span className="font-ethiopic text-4xl font-bold text-gold" lang="am">ታታሪ</span>
          <span className="font-display text-xs uppercase tracking-[0.5em] text-ink/70">TATARI</span>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className="tatari-preloader fixed inset-0 z-[100] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={t("preloader.aria")}
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
    >
      {/* Curtain halves — exit: the horizon splits and slides away */}
      <motion.div
        className={`absolute inset-x-0 top-0 h-1/2 ${curtain}`}
        animate={exiting ? { y: "-100%" } : { y: 0 }}
        transition={{ duration: preloaderConfig.exitMs / 1000, ease: [0.76, 0, 0.24, 1], delay: 0.12 }}
      >
        <div className="tibeb-ghost absolute inset-0" aria-hidden="true" />
      </motion.div>
      <motion.div
        className={`absolute inset-x-0 bottom-0 h-1/2 ${curtain}`}
        animate={exiting ? { y: "100%" } : { y: 0 }}
        transition={{ duration: preloaderConfig.exitMs / 1000, ease: [0.76, 0, 0.24, 1], delay: 0.12 }}
      >
        <div className="tibeb-ghost absolute inset-0" aria-hidden="true" />
      </motion.div>

      {/* Centered brand sequence */}
      <motion.div
        className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 px-6"
        animate={exiting ? { opacity: 0, scale: 0.97 } : { opacity: 1, scale: 1 }}
        transition={{ duration: 0.34, ease: "easeOut" }}
      >
        {/* Sunrise glow rising behind the horizon line */}
        <motion.div
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 h-64 w-[42rem] max-w-[92vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(50%_50%_at_50%_50%,rgba(232,163,23,0.34),transparent_72%)] blur-md"
          initial={{ y: 90, opacity: 0 }}
          animate={exiting ? { y: 90, opacity: 0 } : { y: 8, opacity: 0.85 }}
          transition={{ duration: 1.9, ease: "easeOut" }}
        />

        {/* Horizon line draws across the center */}
        <motion.div
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 h-px w-[min(560px,84vw)] -translate-x-1/2 bg-gradient-to-r from-transparent via-gold to-transparent shadow-[0_0_18px_rgba(232,163,23,0.55)]"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformOrigin: "center" }}
        />

        {/* v2 girder mark — the beam draws in while the sun rises */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.05, duration: 0.4 }}
        >
          <LogoMark size={76} animated />
        </motion.div>

        {/* ታታሪ — letters reveal one by one, blur to sharp */}
        <div className="relative mt-5 flex overflow-hidden pb-1" lang="am" aria-label="ታታሪ">
          {["ታ", "ታ", "ሪ"].map((ch, i) => (
            <motion.span
              key={i}
              className="font-ethiopic text-6xl font-bold text-ink sm:text-7xl"
              initial={{ y: "115%", opacity: 0, filter: "blur(10px)" }}
              animate={exiting ? { opacity: 0 } : { y: "0%", opacity: 1, filter: "blur(0px)" }}
              transition={{ duration: 0.62, delay: 0.45 + i * 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {ch}
            </motion.span>
          ))}
        </div>

        {/* Latin wordmark — letter-spacing settles from wide to normal */}
        <motion.span
          className="font-display text-sm font-semibold uppercase text-gold sm:text-base"
          initial={{ opacity: 0, letterSpacing: "0.85em" }}
          animate={exiting ? { opacity: 0 } : { opacity: 1, letterSpacing: "0.34em" }}
          transition={{ duration: 0.9, delay: 1.15, ease: "easeOut" }}
        >
          TATARI
        </motion.span>

        {/* Tagline in the active language */}
        <motion.p
          className={`max-w-xs text-center text-sm text-muted ${isAm ? "font-ethiopic" : ""}`}
          initial={{ opacity: 0, y: 8 }}
          animate={exiting ? { opacity: 0 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 1.4 }}
        >
          {t("common.tagline")}
        </motion.p>

        {/* Real progress — bar + counter (Ge'ez numerals in Amharic) */}
        <motion.div
          className="absolute bottom-[16%] flex w-64 flex-col items-center gap-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: exiting ? 0 : 1 }}
          transition={{ delay: 0.7, duration: 0.5 }}
          aria-hidden="true"
        >
          <div className="h-[3px] w-full overflow-hidden rounded-full bg-ink/10">
            <div
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold transition-transform duration-300 ease-out will-change-transform"
              style={{ transform: `scaleX(${pct / 100})` }}
            />
          </div>
          <span
            className={`text-xs tabular-nums text-muted/90 ${isAm ? "font-ethiopic text-sm" : "font-display tracking-widest"}`}
          >
            {counter}
          </span>
        </motion.div>
      </motion.div>

      {/* Skip — keyboard accessible, always available */}
      <button
        id="tatari-preloader-skip"
        type="button"
        onClick={finish}
        className="absolute bottom-6 right-6 z-20 rounded-full border border-ink/20 px-4 py-2 text-xs font-medium text-ink/70 transition-colors hover:border-gold hover:text-gold focus-visible:outline-2 focus-visible:outline-gold"
      >
        {t("preloader.skip")}
      </button>
    </motion.div>
  );
}
