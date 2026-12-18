"use client";

/**
 * Hero rotating-word headline — "Your skill is your [word]."
 *
 * Brief rules implemented here:
 *  - The final word swaps every ~2.2s with a masked slide-up + gold shimmer;
 *    the Amharic line below rotates in sync (one shared index state).
 *  - Static server-rendered first word ("strength") for SEO and no-JS:
 *    SSR HTML always contains "Your skill is your strength." unchanged.
 *  - prefers-reduced-motion: the timer never starts — the first word is
 *    rendered statically (identical to the SSR fallback).
 *  - Pause on hover and on focus, and while the tab is hidden.
 *  - aria-live="off": the full sentence is read once from the h1; word
 *    swaps are deliberately silent for screen readers.
 *  - Zero layout shift: an invisible sizer span reserves the width of the
 *    longest enabled word (EN and AM measured separately), so every swap
 *    reflows nothing at 320 / 390 / 768 / 1440 px.
 *
 * Slogans come from Super Admin experience settings (src/lib/slogans.ts
 * defaults; PlatformSetting override; EN/AM parity enforced at save time).
 */

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useT, useLocale } from "@/lib/i18n";
import { SLOGAN_INTERVAL_MS, rotationEnabled, type SloganItem } from "@/lib/slogans";

const EASE = [0.16, 1, 0.3, 1] as const;

export function HeroHeadline({
  items,
  intro,
}: {
  items: SloganItem[];
  intro: boolean;
}) {
  const t = useT();
  const { locale } = useLocale();
  const reduced = useReducedMotion() ?? false;

  const active = React.useMemo(() => items.filter((s) => s.enabled), [items]);
  const list = active.length > 0 ? active : [items[0] ?? { en: "strength", am: "ጥንካሬዎ", enabled: true }];
  const count = list.length;

  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);

  const safeIndex = Math.min(index, count - 1);
  const current = list[safeIndex];

  /* Rotation — the single gate (see rotationEnabled in lib/slogans.ts):
     no reduced-motion motion, no rotation while hovered/focused, while the
     preloader owns the screen, or while the tab is hidden. */
  React.useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    setHidden(document.hidden);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const rotate = rotationEnabled(reduced, paused, intro, count, hidden);
  React.useEffect(() => {
    if (!rotate) return;
    const id = window.setInterval(
      () => setIndex((i) => (i + 1) % count),
      SLOGAN_INTERVAL_MS,
    );
    return () => window.clearInterval(id);
  }, [rotate, count]);

  const longestEn = React.useMemo(
    () => list.reduce((a, b) => (b.en.length > a.length ? b.en : a), ""),
    [list],
  );
  const longestAm = React.useMemo(
    () => list.reduce((a, b) => (b.am.length > a.length ? b.am : a), ""),
    [list],
  );

  const isAm = locale === "am";
  const leadEn = t("hero.sloganLeadEn");
  const leadAm = t("hero.sloganLeadAm");
  const tailAm = t("hero.sloganTailAm");

  const pauseHandlers = {
    onMouseEnter: () => setPaused(true),
    onMouseLeave: () => setPaused(false),
    onFocus: () => setPaused(true),
    onBlur: () => setPaused(false),
  };

  return (
    <div {...pauseHandlers}>
      <h1
        data-hero-title
        tabIndex={-1}
        className="font-display text-balance text-5xl font-bold leading-[1.05] tracking-tight outline-none focus-visible:outline-none sm:text-7xl"
      >
        {isAm ? (
          <>
            <span>{leadAm}</span>{" "}
            <RotatingWord
              word={current.am}
              sizer={longestAm}
              tail={" " + tailAm}
              intro={intro}
              reduced={reduced}
            />
          </>
        ) : (
          <>
            <SplitLead text={leadEn} intro={intro} />
            <RotatingWord word={current.en} sizer={longestEn} tail={"."} intro={intro} reduced={reduced} />
          </>
        )}
      </h1>

      {/* Amharic line — rotates in sync with the headline. Hidden in the
          Amharic locale where the h1 itself is already the Amharic sentence
          (avoids the old duplicate). Breathing room above (mt) keeps it off
          the headline's descenders and gives the gold underline air so it
          never touches the text above it. */}
      {!isAm && (
        <motion.p
          initial={false}
          animate={intro ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 0.7, delay: 0.7 }}
          className="mt-6 flex flex-col items-center gap-3.5 sm:mt-8"
          lang="am"
        >
          <span className="hero-copy-shield font-ethiopic text-xl text-gold/90">
            {leadAm}{" "}
            <RotatingWord
              word={current.am}
              sizer={longestAm}
              intro={intro}
              reduced={reduced}
              subtle
            />{" "}
            {tailAm}
          </span>
          <motion.span
            aria-hidden="true"
            className="h-[3px] w-44 origin-left rounded-full bg-gradient-to-r from-gold to-transparent"
            initial={false}
            animate={intro ? { scaleX: 1 } : { scaleX: 0 }}
            transition={{ duration: 0.9, delay: 0.85, ease: EASE }}
          />
        </motion.p>
      )}
    </div>
  );
}

/* ---------- Lead line — same masked reveal as before, SSR-static ---------- */

function SplitLead({ text, intro }: { text: string; intro: boolean }) {
  const words = React.useMemo(() => text.split(/\s+/).filter(Boolean), [text]);
  return (
    <>
      {words.map((w, i) => (
        <span key={`${w}-${i}`} className="inline-block overflow-hidden align-bottom pb-[0.14em] -mb-[0.14em]">
          <motion.span
            className="inline-block will-change-transform"
            initial={false}
            animate={intro ? { y: "0%", opacity: 1 } : { y: "118%", opacity: 0 }}
            transition={{ duration: 0.72, delay: 0.05 + i * 0.08, ease: EASE }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 ? <span className="inline-block">&nbsp;</span> : null}
        </span>
      ))}
      <span className="inline-block">&nbsp;</span>
    </>
  );
}

/* ---------- The rotating word ----------
   inline-grid stacks the invisible sizer and the animated word in the same
   cell, so the widest word always reserves the box and no swap reflows. */

function RotatingWord({
  word,
  sizer,
  tail = "",
  intro,
  reduced,
  subtle = false,
}: {
  word: string;
  sizer: string;
  /** Trailing punctuation / sentence tail rendered INSIDE the word box,
      hugging the current word — the reserved-width sizer only reserves
      space for the longest word itself, so a period or Amharic tail
      placed outside would float far right of short words (the "stray
      dot" bug). Inside, it slides with the word and always sits tight. */
  tail?: string;
  intro: boolean;
  reduced: boolean;
  subtle?: boolean;
}) {
  if (reduced) {
    // Reduced motion: the first word, static — identical to SSR HTML.
    return (
      <span className={subtle ? "" : "inline-block align-bottom"}>
        {word}
        {tail}
      </span>
    );
  }
  return (
    <>
      {/* Swap layer — fully aria-hidden: the sizer (invisible, width of the
          longest word) and the animated gradient word live here. */}
      <motion.span
        aria-hidden="true"
        data-testid="hero-rotating-word"
        className={`relative inline-grid overflow-hidden align-bottom pb-[0.14em] -mb-[0.14em] ${subtle ? "" : "text-left"}`}
        initial={false}
        animate={intro ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
        transition={{ duration: 0.5, delay: 0.24 }}
      >
        <span className="invisible whitespace-pre [grid-area:1/1]">{sizer}</span>
        <AnimatePresence initial={false}>
          <motion.span
            key={word}
            className={
              subtle
                ? "inline-block whitespace-pre [grid-area:1/1] will-change-transform"
                : "inline-block whitespace-pre bg-[linear-gradient(110deg,var(--gold-deep)_0%,var(--gold)_28%,#f7d774_50%,var(--gold)_72%,var(--gold-deep)_100%)] bg-[length:250%_100%] bg-clip-text text-transparent [grid-area:1/1] will-change-transform animate-slogan-shimmer"
            }
            initial={{ y: "112%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            exit={{ y: "-112%", opacity: 0 }}
            transition={{ duration: 0.55, ease: EASE }}
          >
            {word}
            {tail}
          </motion.span>
        </AnimatePresence>
      </motion.span>
      {/* The single real text node — what screen readers read and what the
          reduced-motion build shows; never duplicated inside the swap layer,
          so copy-paste of the headline stays clean. */}
      <span aria-live="off" className={reduced ? "" : "sr-only"}>
        {word}
        {tail}
      </span>
    </>
  );
}
