"use client";

import * as React from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";
import { useT } from "@/lib/i18n";
import { SectionHeading } from "@/components/ui/primitives";
import {
  VignetteDawn,
  VignetteMorning,
  VignetteMidday,
  VignetteEvening,
} from "@/components/hero/silhouettes";

/* ============================================================
   "A day of work in Addis" — pinned scroll storytelling.
   Four beats change the scene lighting, the illustration and a
   bilingual caption as the user scrolls through a working day.

   Reduced motion / low tier: renders as four calm stacked cards
   with no pinning and no parallax.
   ============================================================ */

const VIGNETTES = [VignetteDawn, VignetteMorning, VignetteMidday, VignetteEvening] as const;

/** Per-beat scene lighting — pure gradient overlays, opacity-animated. */
const LIGHTINGS = [
  "radial-gradient(90% 55% at 22% 88%, rgba(232,120,26,0.20), transparent 60%)", // dawn ember
  "radial-gradient(95% 60% at 55% 85%, rgba(240,166,26,0.24), transparent 62%)", // morning gold
  "radial-gradient(100% 65% at 50% 78%, rgba(244,196,48,0.26), transparent 64%)", // midday bright
  "radial-gradient(95% 55% at 78% 88%, rgba(196,74,110,0.16), rgba(232,120,26,0.14) 45%, transparent 62%)", // evening dusk
];

export function DaySequence({ simplified = false }: { simplified?: boolean }) {
  const t = useT();
  const beats = t("day.beats") as unknown as { time: string; t: string; d: string }[];
  const reduced = useReducedMotion() ?? false;

  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const headOpacity = useTransform(scrollYProgress, [0, 0.14], [1, 0]);
  const headY = useTransform(scrollYProgress, [0, 0.14], [0, -30]);

  if (!Array.isArray(beats) || beats.length !== 4) return null;

  if (simplified || reduced) {
    return (
      <section
        ref={ref}
        className="relative px-4 py-20 sm:px-6"
        aria-label={t("day.title")}
      >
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

  return (
    <section ref={ref} className="relative h-[420vh]" aria-label={t("day.title")}>
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden">
        {/* Lighting crossfades driven by scroll */}
        {LIGHTINGS.map((bg, i) => (
          <BeatLight key={i} progress={scrollYProgress} index={i} bg={bg} />
        ))}

        {/* Heading fades out as the story starts */}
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

        {/* Four crossfading beat scenes */}
        <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-end px-4 pb-[16svh] sm:px-6">
          {beats.map((b, i) => (
            <Beat key={i} progress={scrollYProgress} index={i} time={b.time} title={b.t} body={b.d} />
          ))}
        </div>

        {/* Progress rail */}
        <div className="absolute bottom-8 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
          {beats.map((_, i) => (
            <BeatDot key={i} progress={scrollYProgress} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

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
  // Rise into view, then fall away — no two beats ever overlap.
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
  // Offsets must stay within [0,1] and monotonic — clamp the look-back.
  const scale = useTransform(progress, [Math.max(0, start - 0.06), mid, 0.98], [1, 2.2, 1]);
  const opacity = useTransform(progress, [Math.max(0, start - 0.06), mid], [0.4, 1]);
  return <motion.span className="size-1.5 rounded-full bg-gold" style={{ scale, opacity }} aria-hidden="true" />;
}

/** Scroll ranges: 4 beats spread across the pinned distance. */
function beatRange(index: number): [number, number, number] {
  const seg = 1 / 4;
  const start = index * seg;
  return [start, start + seg * 0.42, start + seg];
}
