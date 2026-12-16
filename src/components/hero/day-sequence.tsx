"use client";

import * as React from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useT, useLocale } from "@/lib/i18n";
import { amFull as amDict } from "@/lib/i18n/am-full";
import { SectionHeading } from "@/components/ui/primitives";
import { useScrollRecalc } from "@/components/hero/use-scroll-recalc";
import {
  VignetteDawn,
  VignetteMorning,
  VignetteMidday,
  VignetteEvening,
} from "@/components/hero/silhouettes";

/* ============================================================
   "A day of work in Addis" — pinned scroll storytelling.

   Desktop (>639px): the original pinned stage — four beats
   crossfade lighting, illustration and a caption as the user
   scrolls through one working day.

   PHONE (≤639px): a dedicated immersive build. The old phone
   behavior reused the desktop stage, which is exactly why it
   felt broken: 100svh grows when the URL bar collapses, the
   useScroll mapping re-measures mid-scroll, beats stutter or
   hang, and the tall heading crushed the scene. The phone build:

     - section height in svh only — STABLE while the URL bar
       collapses, so the scroll mapping never re-measures
     - compact heading that hands over to the scene quickly
     - full-bleed scene panel (~46% of the viewport) with the
       four lighting crossfades
     - a scroll-driven sun that arcs across the whole panel
       (dawn low-left → midday top-center → dusk low-right)
     - bilingual captions (EN + አማርኛ) with Ge'ez beat numerals
     - progress rail with the four times; a soft haptic tick on
       each beat change (skipped under reduced motion)

   Reduced motion / low tier: renders as four calm stacked cards
   with no pinning and no parallax — unchanged, both form factors.
   ============================================================ */

const VIGNETTES = [VignetteDawn, VignetteMorning, VignetteMidday, VignetteEvening] as const;

/** Per-beat scene lighting — pure gradient overlays, opacity-animated. */
const LIGHTINGS = [
  "radial-gradient(90% 55% at 22% 88%, rgba(232,120,26,0.20), transparent 60%)", // dawn ember
  "radial-gradient(95% 60% at 55% 85%, rgba(240,166,26,0.24), transparent 62%)", // morning gold
  "radial-gradient(100% 65% at 50% 78%, rgba(244,196,48,0.26), transparent 64%)", // midday bright
  "radial-gradient(95% 55% at 78% 88%, rgba(196,74,110,0.16), rgba(232,120,26,0.14) 45%, transparent 62%)", // evening dusk
];

const GEEZ_BEATS = ["፩", "፪", "፫", "፬"];

type Beat = { time: string; t: string; d: string };

function useIsPhone(): boolean {
  const [isPhone, setIsPhone] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    setIsPhone(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsPhone(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return isPhone;
}

export function DaySequence({ simplified = false }: { simplified?: boolean }) {
  const t = useT();
  const beats = t("day.beats") as unknown as Beat[];
  const reduced = useReducedMotion() ?? false;
  const isPhone = useIsPhone();
  /* Pinned scroll stories MUST mount after the layout above them is final:
     framer-motion v12 bakes the measured scroll range into native WAAPI
     scroll-timeline animations at mount. Mounting mid-layout (fonts still
     swapping, hero media sizing) bakes a wrong range and every beat maps
     to the wrong scroll window — the phone "story never changes" bug.
     Until the layout settles we render the calm stacked story; the swap
     is one cheap re-render. */
  const settled = useLayoutSettled();

  if (!Array.isArray(beats) || beats.length !== 4) return null;
  if (reduced) return <StackedBeats beats={beats} />;
  if (!settled) return <StackedBeats beats={beats} />;
  /* Phone: the immersive pinned build at ANY motion tier — it animates only
     transform/opacity (4 cheap crossfade layers + a sun arc), far lighter
     than the hero scene. */
  if (isPhone) return <PhoneDaySequence beats={beats} />;
  /* Desktop low tier keeps the calm stacked cards. */
  if (simplified) return <StackedBeats beats={beats} />;
  return <DesktopDaySequence beats={beats} />;
}

/** Resolves once fonts are ready and the window load event has fired
    (hard fallback 2s) — i.e. when the layout above the story is final. */
function useLayoutSettled(): boolean {
  const [settled, setSettled] = React.useState(false);
  React.useEffect(() => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      // Two frames: let the final layout paint before measuring.
      requestAnimationFrame(() => requestAnimationFrame(() => setSettled(true)));
    };
    document.fonts?.ready?.then(finish).catch(finish);
    window.addEventListener("load", finish, { once: true });
    const t = setTimeout(finish, 2000);
    return () => {
      clearTimeout(t);
      window.removeEventListener("load", finish);
    };
  }, []);
  return settled;
}

/* ---------- shared stacked (reduced motion) ---------- */

function StackedBeats({ beats }: { beats: Beat[] }) {
  const t = useT();
  return (
    <section className="relative px-4 py-20 sm:px-6" aria-label={t("day.title")}>
      <div className="mx-auto max-w-6xl">
        <SectionHeading eyebrow={t("day.eyebrow")} title={t("day.title")} subtitle={t("day.subtitle")} />
        <div className="grid gap-4 sm:grid-cols-2">
          {beats.map((b, i) => {
            const V = VIGNETTES[i];
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.55, delay: i * 0.08 }}
                className="lattice-corner overflow-hidden rounded-2xl border border-line bg-surface/70"
              >
                <div className="relative h-44 bg-[#0B0D0C]" style={{ backgroundImage: LIGHTINGS[i] }}>
                  <V className="size-full" />
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-widest text-gold">{b.time}</p>
                  <h3 className="mt-1.5 font-semibold">{b.t}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{b.d}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- desktop pinned stage (unchanged behavior) ---------- */

function DesktopDaySequence({ beats }: { beats: Beat[] }) {
  const t = useT();
  useScrollRecalc();
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const headOpacity = useTransform(scrollYProgress, [0, 0.14], [1, 0]);
  const headY = useTransform(scrollYProgress, [0, 0.14], [0, -30]);

  return (
    <section ref={ref} className="relative h-[420vh]" aria-label={t("day.title")}>
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden">
        {LIGHTINGS.map((bg, i) => (
          <BeatLight key={i} progress={scrollYProgress} index={i} bg={bg} />
        ))}

        <motion.div
          className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center gap-3 px-4 pt-24 text-center sm:px-6"
          style={{ opacity: headOpacity, y: headY }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold-soft px-3 py-1 text-xs font-semibold uppercase tracking-widest text-gold">
            {t("day.eyebrow")}
          </span>
          <h2 className="font-display text-balance text-3xl font-bold sm:text-5xl">{t("day.title")}</h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{t("day.subtitle")}</p>
        </motion.div>

        <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-end px-4 pb-[16svh] sm:px-6">
          {beats.map((b, i) => (
            <Beat key={i} progress={scrollYProgress} index={i} time={b.time} title={b.t} body={b.d} />
          ))}
        </div>

        <div className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
          {beats.map((_, i) => (
            <BeatDot key={i} progress={scrollYProgress} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- phone immersive build ---------- */

function PhoneDaySequence({ beats }: { beats: Beat[] }) {
  const t = useT();
  const { locale } = useLocale();
  useScrollRecalc();
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  const headOpacity = useTransform(scrollYProgress, [0, 0.1], [1, 0]);
  const headY = useTransform(scrollYProgress, [0, 0.1], [0, -18]);

  /* Sun arc across the panel: dawn low-left → midday top-center → dusk low-right. */
  const sunX = useTransform(scrollYProgress, [0, 0.25, 0.5, 0.75, 1], ["8%", "26%", "50%", "74%", "92%"]);
  const sunY = useTransform(scrollYProgress, [0, 0.25, 0.5, 0.75, 1], [86, 46, 10, 46, 88]);
  const sunScale = useTransform(scrollYProgress, [0, 0.5, 1], [0.9, 1.25, 0.85]);
  const sunOpacity = useTransform(scrollYProgress, [0, 0.06, 0.94, 1], [0, 1, 1, 0.6]);

  /* Bilingual captions: the Amharic mirror for EN readers (and vice versa)
     comes straight from the other dictionary — parity is structural. */
  const amBeats = React.useMemo(() => {
    if (locale === "am") return null;
    const out = (amDict as { day?: { beats?: Beat[] } } | undefined)?.day?.beats as Beat[] | undefined;
    return out && out.length === 4 ? out : null;
  }, [locale]);

  /* Beat index tracking for the haptic tick — one gentle pulse per scene
     change, never during reduced motion (those users get StackedBeats). */
  const beatRef = React.useRef(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const idx = Math.min(3, Math.floor(v * 4));
    if (idx !== beatRef.current) {
      beatRef.current = idx;
      try {
        navigator.vibrate?.(8);
      } catch {
        /* device without haptics — silent */
      }
    }
  });

  return (
    <section ref={ref} className="relative h-[480svh]" aria-label={t("day.title")}>
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden">
        {LIGHTINGS.map((bg, i) => (
          <BeatLight key={i} progress={scrollYProgress} index={i} bg={bg} />
        ))}

        {/* Sun arc — the through-line of the whole day */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 z-[5]"
          style={{ x: sunX, y: sunY, scale: sunScale, opacity: sunOpacity }}
        >
          <div className="size-[30vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(50%_50%_at_50%_50%,rgba(244,196,48,0.9),rgba(232,140,23,0.32)_55%,transparent_72%)] blur-[2px]" />
        </motion.div>

        {/* Compact heading — hands over to the scene fast */}
        <motion.div
          className="relative z-10 mx-auto flex w-full flex-col items-center gap-2 px-4 pt-[max(env(safe-area-inset-top),20px)] text-center"
          style={{ opacity: headOpacity, y: headY }}
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold-soft px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-gold">
            {t("day.eyebrow")}
          </span>
          <h2 className="font-display text-balance text-2xl font-bold">{t("day.title")}</h2>
        </motion.div>

        {/* Full-bleed scene panel — the illustration owns the screen */}
        <div className="relative z-10 mt-2 h-[44svh] w-full">
          {beats.map((_, i) => {
            const V = VIGNETTES[i];
            return <PhoneScene key={i} progress={scrollYProgress} index={i} children={<V className="size-full" />} />;
          })}
        </div>

        {/* Bilingual caption card */}
        <div className="relative z-10 mx-auto w-full flex-1 px-4 pb-[max(env(safe-area-inset-bottom),76px)]">
          {beats.map((b, i) => (
            <PhoneCaption
              key={i}
              progress={scrollYProgress}
              index={i}
              beat={b}
              amBeat={amBeats?.[i] ?? null}
            />
          ))}
        </div>

        {/* Progress rail — Ge'ez numerals, honest position */}
        <div className="absolute bottom-[max(env(safe-area-inset-bottom),20px)] left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-glass px-3 py-1.5">
          {beats.map((b, i) => (
            <PhoneDot key={i} progress={scrollYProgress} index={i} label={GEEZ_BEATS[i]} title={b.time} />
          ))}
        </div>
      </div>
    </section>
  );
}

function PhoneScene({
  progress,
  index,
  children,
}: {
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  index: number;
  children: React.ReactNode;
}) {
  const [start, mid, end] = beatRange(index);
  const opacity = useTransform(progress, [start, mid, end], [index === 0 ? 1 : 0, 1, index === 3 ? 1 : 0]);
  const scale = useTransform(progress, [start, mid, end], [index === 0 ? 1 : 1.08, 1, index === 3 ? 1 : 1.05]);
  return (
    <motion.div className="absolute inset-0" style={{ opacity, scale }}>
      {children}
    </motion.div>
  );
}

function PhoneCaption({
  progress,
  index,
  beat,
  amBeat,
}: {
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  index: number;
  beat: Beat;
  amBeat: Beat | null;
}) {
  const [start, mid, end] = beatRange(index);
  const opacity = useTransform(progress, [start, mid, end], [index === 0 ? 1 : 0, 1, index === 3 ? 1 : 0]);
  const y = useTransform(
    progress,
    [start, mid, end],
    [index === 0 ? 0 : 26, 0, index === 3 ? 0 : -26],
  );
  return (
    <motion.div
      className="absolute inset-x-4"
      style={{ opacity, y }}
    >
      <div className="glass rounded-2xl border border-line p-4 text-center">
        <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-gold">
          <span className="font-ethiopic me-2 text-sm" lang="am" aria-hidden="true">{GEEZ_BEATS[index]}</span>
          {beat.time}
        </p>
        <h3 className="mt-1 font-display text-balance text-lg font-bold">{beat.t}</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">{beat.d}</p>
        {amBeat && (
          <div className="mt-2.5 border-t border-line pt-2" lang="am">
            <p className="font-ethiopic text-sm font-semibold text-gold/90">{amBeat.t}</p>
            <p className="font-ethiopic mt-0.5 text-xs leading-relaxed text-muted">{amBeat.d}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function PhoneDot({
  progress,
  index,
  label,
  title,
}: {
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  index: number;
  label: string;
  title: string;
}) {
  const [start, mid] = beatRange(index);
  const scale = useTransform(progress, [Math.max(0, start - 0.05), mid], [0.9, 1.25]);
  const opacity = useTransform(progress, [Math.max(0, start - 0.05), mid], [0.45, 1]);
  return (
    <motion.span
      className="font-ethiopic grid size-6 place-items-center rounded-full bg-gold/10 text-[11px] font-bold text-gold"
      style={{ scale, opacity }}
      title={title}
      aria-hidden="true"
    >
      {label}
    </motion.span>
  );
}

/* ---------- desktop beat pieces (as shipped) ---------- */

function BeatLight({
  progress,
  index,
  bg,
}: {
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  index: number;
  bg: string;
}) {
  const opacity = useTransform(progress, beatRange(index), [index === 0 ? 1 : 0, 1, index === 3 ? 1 : 0]);
  return <motion.div className="absolute inset-0" style={{ backgroundImage: bg, opacity }} aria-hidden="true" />;
}

function Beat({
  progress,
  index,
  time,
  title,
  body,
}: {
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  index: number;
  time: string;
  title: string;
  body: string;
}) {
  const V = VIGNETTES[index];
  const [rangeStart, rangeMid, rangeEnd] = beatRange(index);
  const opacity = useTransform(
    progress,
    [rangeStart, rangeMid, rangeEnd],
    [index === 0 ? 1 : 0, 1, index === 3 ? 1 : 0],
  );
  const y = useTransform(
    progress,
    [rangeStart, rangeMid, rangeEnd],
    [index === 0 ? 0 : 46, 0, index === 3 ? 0 : -46],
  );
  const scale = useTransform(
    progress,
    [rangeStart, rangeMid, rangeEnd],
    [index === 0 ? 1 : 0.96, 1, index === 3 ? 1 : 0.98],
  );
  return (
    <motion.div className="absolute inset-0 flex flex-col items-center justify-end gap-5 pb-[6svh] text-center" style={{ opacity, y, scale }}>
      <div className="h-52 w-full max-w-xl sm:h-72">
        <V className="size-full" />
      </div>
      <div className="flex flex-col items-center gap-1.5">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.3em] text-gold">{time}</p>
        <h3 className="font-display text-balance text-2xl font-bold sm:text-4xl">{title}</h3>
        <p className="max-w-xl text-sm leading-relaxed text-muted sm:text-base">{body}</p>
      </div>
    </motion.div>
  );
}

function BeatDot({
  progress,
  index,
}: {
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  index: number;
}) {
  const [start, mid] = beatRange(index);
  const scale = useTransform(progress, [Math.max(0, start - 0.06), mid, 0.98], [1, 2.2, 1]);
  const opacity = useTransform(progress, [Math.max(0, start - 0.06), mid], [0.4, 1]);
  return <motion.span className="size-1.5 rounded-full bg-gold" style={{ scale, opacity }} aria-hidden="true" />;
}

/** Scroll ranges: 4 beats spread across the pinned distance, with a short
    OVERLAP between neighbors so the crossfade never blanks — the incoming
    beat starts rising (0.04) before the outgoing one fully exits. The first
    beat starts visible; the last holds to the end of the pin. */
function beatRange(index: number): [number, number, number] {
  const seg = 1 / 4;
  const start = Math.max(0, index * seg - 0.04);
  const mid = index * seg + seg * 0.5;
  const end = index === 3 ? 1 : index * seg + seg + 0.04;
  return [start, mid, end];
}
