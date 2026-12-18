"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight, Briefcase, ChevronDown, Handshake, HardHat, HousePlus,
  Paintbrush, Sparkles, Users, Wrench, Zap, Droplets, Hammer, Sprout,
  Flower2, Truck, CarFront, UtensilsCrossed, MonitorSmartphone, Flame,
  Settings, GraduationCap, Phone, QrCode, ShieldCheck, Star, MapPin,
} from "lucide-react";
import { useT } from "@/lib/i18n";
import { useTheme } from "@/components/site/providers";
import { CATEGORIES } from "@/lib/taxonomy";
import type { ExperienceConfig } from "@/lib/experience";
import type { SloganItem } from "@/lib/slogans";
import { TatariBadge, BadgeRow } from "@/components/site/tatari-badge";
import { SampleBadge, MatchDisclaimer } from "@/components/site/shared";
import { SectionHeading, Button, Card, Badge, EmptyState } from "@/components/ui/primitives";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent, AccordionStyles } from "@/components/ui/accordion";
import { FAQSection } from "@/components/site/faq-section";
import { Preloader, resolvePreloaderMode, type PreloaderMode } from "@/components/site/preloader";
import { HeroHeadline } from "@/components/site/hero-headline";
import { resolveTier, type MotionTier } from "@/components/hero/quality";
import { HeroScene, HeroMediaLayer } from "@/components/hero/hero-scene";
import { HeroMedia } from "@/components/hero/hero-media";
import { DaySequence } from "@/components/hero/day-sequence";
import { SplitWords, MagneticLink, CountUp, TibebDivider } from "@/components/hero/motion-bits";
import { formatMoney } from "@/lib/utils";

export type FeaturedJob = {
  id: string; title: string; org: string; category: string; subCity: string | null;
  payMin: number | null; payMax: number | null; payPeriod: string | null; jobType: string; isSample: boolean;
};
export type FeaturedWorker = {
  id: string; name: string; headline: string; subCity: string | null;
  experienceYears: number; level: number; isSample: boolean;
};
type Stats = { workers: number; jobs: number; bookings: number; verified: number };

const CAT_ICONS: Record<string, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  HardHat, Zap, Droplets, Hammer, Sparkles, Sprout, Flower2, Truck,
  CarFront, UtensilsCrossed, MonitorSmartphone, Paintbrush, Flame, Settings, Wrench,
};

/** Layout-effect-safe hook: flips intro state before first paint. */
const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

/** Fixed backdrop that follows the "sunrise-to-sunset work day" scroll metaphor
    across the sections below the hero. Theme-aware: smoky charcoal day cycle
    in dark/OLED, warm paper day cycle in light.

    Reactivity contract: colors are recomputed from the CURRENT theme palette
    on every scroll event (useMotionValueEvent + .set()) — never captured in
    a one-shot useTransform output range. This is the fix for the old bug
    where switching theme mid-session left the backdrop (the biggest surface
    on the page) painted in the previous theme's colors. */
function SunriseBackdrop() {
  const { scrollYProgress } = useScroll();
  const { theme } = useTheme();

  const palettes: Record<"dark" | "black" | "light", { dawn: number[]; mid: number[]; dusk: number[]; glow: number[] }> = {
    dark: { dawn: [11, 13, 12], mid: [22, 19, 10], dusk: [13, 11, 16], glow: [0.12, 0.22, 0.16, 0.08] },
    black: { dawn: [0, 0, 0], mid: [10, 8, 3], dusk: [4, 3, 8], glow: [0.1, 0.18, 0.13, 0.06] },
    light: { dawn: [247, 243, 234], mid: [245, 238, 222], dusk: [238, 229, 210], glow: [0.12, 0.2, 0.14, 0.07] },
  };

  /* Latest palette without re-subscribing: refs read inside scroll events. */
  const palRef = React.useRef(palettes[theme]);
  palRef.current = palettes[theme];

  const backgroundColor = useMotionValue(`rgb(${palettes[theme].dawn.join(",")})`);
  const glowOpacity = useMotionValue(palettes[theme].glow[0]);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const p = palRef.current;
    const lerp = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);
    const mix = (c1: number[], c2: number[], t: number) =>
      `rgb(${lerp(c1[0], c2[0], t)},${lerp(c1[1], c2[1], t)},${lerp(c1[2], c2[2], t)})`;
    // Piecewise map: 0 → dawn, 0.35 → mid, 0.7 → mid, 1 → dusk.
    let rgb: string;
    let glow: number;
    if (v <= 0.35) {
      const t = v / 0.35;
      rgb = mix(p.dawn, p.mid, t);
      glow = p.glow[0] + (p.glow[1] - p.glow[0]) * t;
    } else if (v <= 0.7) {
      rgb = mix(p.mid, p.mid, (v - 0.35) / 0.35);
      glow = p.glow[1] + (p.glow[2] - p.glow[1]) * ((v - 0.35) / 0.35);
    } else {
      const t = (v - 0.7) / 0.3;
      rgb = mix(p.mid, p.dusk, t);
      glow = p.glow[2] + (p.glow[3] - p.glow[2]) * t;
    }
    backgroundColor.set(rgb);
    glowOpacity.set(glow);
  });

  return (
    <>
      <motion.div style={{ backgroundColor }} className="fixed inset-0 -z-10" aria-hidden="true" />
      <motion.div
        style={{ opacity: glowOpacity }}
        className="fixed inset-x-0 top-[55vh] -z-10 h-[60vh] bg-[radial-gradient(60%_50%_at_50%_50%,rgba(232,163,23,0.28),transparent_70%)]"
        aria-hidden="true"
      />
    </>
  );
}

const DUST = [
  { left: "6%", delay: "0s", dur: "16s", size: 3 }, { left: "18%", delay: "2.5s", dur: "13s", size: 2 },
  { left: "31%", delay: "5s", dur: "18s", size: 3 }, { left: "44%", delay: "1s", dur: "15s", size: 2 },
  { left: "57%", delay: "4s", dur: "17s", size: 3 }, { left: "68%", delay: "0.5s", dur: "14s", size: 2 },
  { left: "79%", delay: "3s", dur: "19s", size: 3 }, { left: "90%", delay: "6s", dur: "12s", size: 2 },
];

function Dust() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {DUST.map((d, i) => (
        <span
          key={i}
          className="animate-dust absolute bottom-0 rounded-full bg-gold/70 blur-[1px]"
          style={{ left: d.left, width: d.size, height: d.size, animationDelay: d.delay, animationDuration: d.dur }}
        />
      ))}
    </div>
  );
}

/* ---------- Category marquee — all 15 real categories ---------- */

function CategoryMarquee() {
  const t = useT();
  const renderItems = (hidden: boolean) =>
    CATEGORIES.map((c, i) => {
      const Icon = CAT_ICONS[c.icon] ?? Wrench;
      return (
        <Link
          key={`${c.slug}-${i}`}
          href={`/browse/jobs?category=${c.slug}`}
          aria-hidden={hidden || undefined}
          tabIndex={hidden ? -1 : undefined}
          className="group flex shrink-0 items-center gap-2.5 py-3 text-sm text-muted transition-colors hover:text-gold focus-visible:text-gold"
        >
          <Icon className="size-5 text-gold/80 transition-transform group-hover:scale-110" strokeWidth={1.7} aria-hidden="true" />
          <span className="whitespace-nowrap font-medium">{c.en}</span>
          <span className="font-ethiopic whitespace-nowrap text-xs text-muted/70" lang="am">{c.am}</span>
          <span className="ms-2 text-gold/40">•</span>
        </Link>
      );
    });

  return (
    <section
      className="marquee-track relative overflow-hidden border-y border-line bg-surface/30 py-4"
      aria-label={t("categories.title")}
    >
      <div className="marquee-inner flex w-max animate-marquee items-center gap-10 motion-reduce:animate-none">
        <div className="flex items-center gap-10">{renderItems(false)}</div>
        <div className="flex items-center gap-10">{renderItems(true)}</div>
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-bg to-transparent" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-bg to-transparent" aria-hidden="true" />
    </section>
  );
}

/* ============================================================ */

export function HomeClient({
  dbReady,
  demoData,
  stats,
  featuredJobs,
  featuredWorkers,
  exp,
  slogans,
}: {
  dbReady: boolean;
  demoData: boolean;
  stats: Stats;
  featuredJobs: FeaturedJob[];
  featuredWorkers: FeaturedWorker[];
  exp: ExperienceConfig;
  slogans: SloganItem[];
}) {
  const t = useT();

  /* Intro gate: the preloader decides before first paint whether the
     hero entrance should wait for its exit. Default true = content is
     visible immediately for SEO, no-JS, and repeat visits. */
  const [intro, setIntro] = React.useState(true);
  const [preloaderMode, setPreloaderMode] = React.useState<PreloaderMode>(null);
  const [mediaFailed, setMediaFailed] = React.useState(false);
  const [tier, setTier] = React.useState<MotionTier>("low");

  useIsoLayoutEffect(() => {
    const mode = resolvePreloaderMode(exp.preloader);
    if (mode) {
      setPreloaderMode(mode);
      if (mode === "full") setIntro(false); // hero entrance waits for the exit
    }
    setTier(resolveTier(exp.motionQuality));
  }, [exp.preloader, exp.motionQuality]);

  /* When the cinematic scene is disabled, still signal hero-ready so the
     preloader progress reflects reality. */
  React.useEffect(() => {
    if (!exp.cinematicHero) window.dispatchEvent(new CustomEvent("tatari:hero-ready"));
  }, [exp.cinematicHero]);

  const daySimplified = tier === "low";

  return (
    <div className="relative">
      <SunriseBackdrop />
      <AccordionStyles />
      <Preloader mode={preloaderMode} onComplete={() => setIntro(true)} />

      {/* ============ CINEMATIC HERO ============ */}
      <section
        className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-4 pt-24 text-center sm:px-6"
      >
        {exp.cinematicHero ? (
          <>
            {/* Photo mode — the licensed photo renders BEHIND the drawn
                scene (worker crew, dust, embers above it). If it fails to
                load or Save-Data/2g is on, mediaFailed flips and the full
                code-generated scene takes over seamlessly. */}
            {exp.heroMode === "photo" && exp.heroMedia && !mediaFailed && (
              <HeroMedia media={exp.heroMedia} onFail={() => setMediaFailed(true)} />
            )}
            <HeroScene
              tier={tier}
              cursorGlow={exp.cursorGlow}
              photoBackdrop={exp.heroMode === "photo" && !mediaFailed}
            />
          </>
        ) : (
          <Dust />
        )}

        {/* theme-aware seam: the cinematic scene dissolves into the page */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-36 z-[1]"
          style={{
            background: "linear-gradient(to top, var(--bg) 0%, transparent 100%)",
          }}
          aria-hidden="true"
        />

        {/* Option B video slot — replaces the scene above; photos are
            handled behind the scene via <HeroMedia />. */}
        {!exp.cinematicHero || exp.heroMode !== "video" || !exp.heroMedia || mediaFailed
          ? null : (
          <HeroMediaLayer media={exp.heroMedia} onFail={() => setMediaFailed(true)} />
        )}

        <div className="relative z-10 flex max-w-4xl flex-col items-center gap-6">
          <motion.span
            initial={false}
            animate={intro ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.5, delay: 0.05 }}
            className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-gold"
          >
            <Sparkles className="size-3.5" aria-hidden="true" />
            {t("hero.eyebrow")}
          </motion.span>

          {/* Rotating-word headline — static SSR fallback, reduced-motion
              safe, zero CLS (see hero-headline.tsx). */}
          <HeroHeadline items={slogans} intro={intro} />

          <motion.p
            initial={false}
            animate={intro ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.6, delay: 0.82 }}
            className="hero-copy-shield max-w-2xl text-pretty text-base leading-relaxed text-muted sm:text-lg"
          >
            {t("hero.subtitle")}
          </motion.p>

          <motion.div
            initial={false}
            animate={intro ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{ duration: 0.6, delay: 0.94 }}
            className="hero-ctas-phone flex w-full flex-col items-center gap-3 sm:flex-row sm:justify-center"
          >
            <MagneticLink href="/register?role=WORKER" variant="gold" pulse className="w-full sm:w-auto">
              {t("hero.ctaWork")} <ArrowRight />
            </MagneticLink>
            <MagneticLink href="/business" variant="outline" className="w-full sm:w-auto">
              {t("hero.ctaHire")} <ArrowRight />
            </MagneticLink>
            <MagneticLink href="/services" variant="outline" className="w-full sm:w-auto">
              {t("hero.ctaService")} <ArrowRight />
            </MagneticLink>
          </motion.div>

          <motion.p
            initial={false}
            animate={intro ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: 0.6, delay: 1.08 }}
            className="flex items-center gap-2 text-xs text-muted"
          >
            <ShieldCheck className="size-3.5 text-green" aria-hidden="true" />
            {t("hero.badgeNote")}
          </motion.p>
        </div>

        <motion.div
          initial={false}
          animate={intro ? { opacity: 1 } : { opacity: 0 }}
          transition={{ delay: 1.5, duration: 0.7 }}
          className="absolute bottom-8 z-10 flex flex-col items-center gap-1.5 text-xs text-muted"
        >
          {t("hero.scrollCue")}
          <motion.span animate={{ y: [0, 7, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}>
            <ChevronDown className="size-4 text-gold" aria-hidden="true" />
          </motion.span>
        </motion.div>
      </section>

      {/* ============ CATEGORY MARQUEE (15 real categories) ============ */}
      {exp.categoryMarquee && <CategoryMarquee />}

      {/* ============ A DAY OF WORK IN ADDIS (pinned storytelling) ============ */}
      {exp.daySequence && (
        <>
          <DaySequence simplified={daySimplified} />
          <TibebDivider />
        </>
      )}

      {/* ============ PROBLEM STORY ============ */}
      <section className="relative px-4 py-28 sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.6 }}
            className="flex flex-col gap-6"
          >
            <SectionHeading eyebrow={t("problem.eyebrow")} title={t("problem.title")} align="start" />
            <p className="text-pretty leading-relaxed text-muted">{t("problem.p1")}</p>
            <p className="text-pretty leading-relaxed text-muted">{t("problem.p2")}</p>
            <blockquote className="font-ethiopic rounded-2xl border-s-2 border-gold bg-surface/70 p-5 text-sm leading-relaxed text-ink/90">
              {t("problem.quote")}
            </blockquote>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.7 }}
            className="relative flex items-center justify-center"
          >
            <div className="badge-metal grid aspect-square w-full max-w-sm place-items-center rounded-3xl">
              <div className="flex flex-col items-center gap-4 text-center">
                <HardHat className="size-16 text-gold" strokeWidth={1.4} aria-hidden="true" />
                <p className="font-display text-4xl font-bold text-gold">ታታሪ</p>
                <p className="max-w-[220px] text-sm text-muted">The hardworking one. Honored, verified, hired.</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <TibebDivider />

      {/* ============ HOW IT WORKS ============ */}
      <section className="relative px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <SectionHeading eyebrow={t("how.eyebrow")} title={t("how.title")} />
          <Tabs defaultValue="workers" className="mx-auto max-w-4xl">
            <TabsList className="max-w-full justify-start overflow-x-auto sm:w-auto sm:justify-center">
              <TabsTrigger value="workers"><HardHat className="size-4" /> {t("how.tabWorkers")}</TabsTrigger>
              <TabsTrigger value="businesses"><Briefcase className="size-4" /> {t("how.tabBusinesses")}</TabsTrigger>
              <TabsTrigger value="customers"><Handshake className="size-4" /> {t("how.tabCustomers")}</TabsTrigger>
            </TabsList>
            {([
              ["workers", "stepsWorkers", "/register?role=WORKER", t("nav.findWork")],
              ["businesses", "stepsBusinesses", "/register?role=EMPLOYER_OWNER", t("nav.hireTalent")],
              ["customers", "stepsCustomers", "/register?role=CUSTOMER", t("nav.bookService")],
            ] as const).map(([value, key, href, cta]) => (
              <TabsContent key={value} value={value}>
                <ol className="grid gap-4 sm:grid-cols-2">
                  {(t(`how.${key}`) as unknown as { t: string; d: string }[]).map((s, i) => (
                    <li key={i} className="lattice-corner rounded-2xl border border-line bg-surface/70 p-5">
                      <span className="font-display text-2xl font-bold text-gold/60">{String(i + 1).padStart(2, "0")}</span>
                      <h3 className="mt-1 font-semibold">{s.t}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.d}</p>
                    </li>
                  ))}
                </ol>
                <div className="mt-6 text-center">
                  <Link href={href}><Button>{cta} <ArrowRight /></Button></Link>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </section>

      {/* ============ CATEGORY EXPLORER ============ */}
      <section className="relative px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow={t("categories.eyebrow")} title={t("categories.title")} subtitle={t("categories.subtitle")} />
          <div className="snap-row sm:grid sm:grid-cols-3 lg:grid-cols-5 sm:gap-3 -mx-4 px-4 sm:mx-0 sm:px-0">
            {CATEGORIES.map((c, i) => {
              const Icon = CAT_ICONS[c.icon] ?? Wrench;
              return (
                <motion.div
                  key={c.slug}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.4, delay: (i % 5) * 0.05 }}
                  className="pressable group relative w-[46vw] max-w-[190px] shrink-0 overflow-hidden rounded-2xl border border-line bg-surface/70 p-4 transition-all duration-300 hover:-translate-y-1 hover:border-gold/50 hover:shadow-[0_14px_40px_-18px_rgba(232,163,23,0.35)] sm:w-auto sm:max-w-none"
                >
                  <div className="pointer-events-none absolute inset-0 -z-0 bg-[radial-gradient(80%_60%_at_50%_0%,var(--gold-soft),transparent)] opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                  <Icon className="size-6 text-gold" strokeWidth={1.7} aria-hidden="true" />
                  <h3 className="mt-3 text-sm font-semibold leading-snug">{c.en}</h3>
                  <p className="font-ethiopic text-xs text-muted" lang="am">{c.am}</p>
                  <div className="mt-3 hidden flex-col gap-1 group-hover:flex">
                    {c.sub.slice(0, 3).map((s) => (
                      <span key={s.slug} className="text-[11px] text-muted">• {s.en}</span>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Link href={`/browse/jobs?category=${c.slug}`} className="text-[11px] font-medium text-gold hover:underline">
                      {t("categories.viewJobs")} →
                    </Link>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      <TibebDivider />

      {/* ============ BADGE LADDER ============ */}
      <section className="relative px-4 py-24 sm:px-6">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow={t("badge.eyebrow")} title={t("badge.title")} subtitle={t("badge.subtitle")} align="start" />
            <div className="space-y-3">
              {(t("badge.levels") as unknown as { n: string; name: string; d: string }[]).map((l, i) => (
                <div key={i} className="flex items-start gap-3 rounded-xl border border-line bg-surface/60 p-4">
                  <TatariBadge level={i} withLabel={false} size={40} />
                  <div>
                    <p className="text-sm font-semibold">
                      {l.n} — {l.name}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">{l.d}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link href="/trust" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-gold hover:underline">
              {t("badge.cta")} <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="flex justify-center">
            <div className="badge-metal w-full max-w-sm rounded-3xl p-8">
              <p className="text-center text-xs font-semibold uppercase tracking-widest text-gold">Tatari Badge</p>
              <div className="mt-6"><BadgeRow level={3} /></div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ LIVE STATS (real database values, count-up) ============ */}
      <section className="relative px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <SectionHeading eyebrow={t("stats.eyebrow")} title={t("stats.title")} subtitle={t("stats.subtitle")} />
          {!dbReady && (
            <p className="mx-auto mb-8 max-w-xl rounded-xl border border-gold/30 bg-gold-soft p-3 text-center text-xs text-ink/80">
              {t("common.dbSetup")}
            </p>
          )}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {([
              [stats.workers, t("stats.workers")],
              [stats.jobs, t("stats.jobs")],
              [stats.bookings, t("stats.bookings")],
              [11, t("stats.subcities")],
            ] as const).map(([n, label], i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="lattice-corner rounded-2xl border border-line bg-surface/70 p-6 text-center"
              >
                <CountUp value={n} className="font-display text-4xl font-bold text-gold sm:text-5xl" />
                <p className="mt-1.5 text-xs text-muted sm:text-sm">{label}</p>
                {n === 0 && <Badge tone="muted" className="mt-2">{t("stats.launching")}</Badge>}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FEATURED (real data only) ============ */}
      <section className="relative px-4 py-24 sm:px-6">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading title={t("featured.jobsTitle")} align="start" />
            {featuredJobs.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="size-8" />}
                title={t("featured.emptyJobs").split(".")[0]}
                body={t("featured.emptyJobs")}
                action={<Link href="/register?role=EMPLOYER_OWNER"><Button>{t("featured.ctaJobs")}</Button></Link>}
              />
            ) : (
              <ul className="space-y-3">
                {featuredJobs.map((j) => (
                  <li key={j.id} className="lattice-corner rounded-2xl border border-line bg-surface/70 p-5 transition-colors hover:border-gold/40">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold leading-snug">{j.title}</h3>
                        <p className="mt-1 text-xs text-muted">
                          {j.org} • {j.category}
                          {j.subCity ? <> • <MapPin className="inline size-3" aria-hidden="true" /> {j.subCity}</> : null}
                        </p>
                      </div>
                      {j.isSample && <SampleBadge />}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Badge tone="gold">{formatMoney(j.payMin)}{j.payMax ? `–${formatMoney(j.payMax)}` : ""} {t("common.perDay")}</Badge>
                      <Badge tone="muted">{j.jobType.toLowerCase().replace("_", " ")}</Badge>
                      <Link href={`/browse/jobs?open=${j.id}`} className="ms-auto text-xs font-medium text-gold hover:underline">
                        {t("common.apply")} →
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/browse/jobs" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gold hover:underline">
              {t("common.viewAll")} <ArrowRight className="size-4" />
            </Link>
          </div>
          <div>
            <SectionHeading title={t("featured.workersTitle")} align="start" />
            {featuredWorkers.length === 0 ? (
              <EmptyState
                icon={<Users className="size-8" />}
                title={t("stats.launching")}
                body={t("featured.emptyWorkers")}
                action={<Link href="/register?role=WORKER"><Button>{t("featured.ctaWorkers")}</Button></Link>}
              />
            ) : (
              <ul className="space-y-3">
                {featuredWorkers.map((w) => (
                  <li key={w.id} className="flex items-center gap-4 rounded-2xl border border-line bg-surface/70 p-4 transition-colors hover:border-gold/40">
                    <TatariBadge level={w.level} withLabel={false} size={44} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-semibold">
                        {w.name} {w.isSample && <SampleBadge />}
                      </p>
                      <p className="truncate text-xs text-muted">{w.headline}</p>
                      <p className="mt-0.5 text-[11px] text-muted/80">
                        {w.subCity ? `${w.subCity} • ` : ""}{w.experienceYears}+ {t("browse.experienceYears")}
                      </p>
                    </div>
                    <Link href="/browse/professionals" className="ms-auto shrink-0 text-xs font-medium text-gold hover:underline">
                      {t("common.seeProfile")} →
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/browse/professionals" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gold hover:underline">
              {t("common.viewAll")} <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
        {demoData && (
          <p className="mx-auto mt-8 max-w-xl rounded-xl border border-red/30 bg-red-soft p-3 text-center text-xs text-red">
            Sample content is visible because SEED_DEMO_DATA=true. Real listings replace it automatically once real users post.
          </p>
        )}
      </section>

      {/* ============ AGENTS ============ */}
      <section className="relative px-4 py-24 sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-8 rounded-3xl border border-gold/30 bg-gradient-to-b from-gold-soft/60 to-transparent p-10 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-gold-soft text-gold">
            <QrCode className="size-7" aria-hidden="true" />
          </span>
          <div className="space-y-3">
            <span className="text-xs font-semibold uppercase tracking-widest text-gold">{t("agents.eyebrow")}</span>
            <h2 className="font-display text-3xl font-bold sm:text-4xl">{t("agents.title")}</h2>
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted">{t("agents.body")}</p>
          </div>
          <Link href="/register?role=AGENT"><Button variant="outline">{t("agents.cta")} <ArrowRight /></Button></Link>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section className="relative px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <SectionHeading eyebrow={t("faqHome.eyebrow")} title={t("faqHome.title")} />
          <FAQSection />
        </div>
      </section>

      {/* ============ CTA BAND ============ */}
      <section className="relative px-4 pb-24 pt-8 sm:px-6">
        <div className="mx-auto max-w-6xl rounded-3xl border border-line bg-surface/80 p-10 text-center sm:p-14">
          <h2 className="font-display text-balance text-3xl font-bold sm:text-5xl">{t("ctaBand.title")}</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">{t("ctaBand.subtitle")}</p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/register?role=WORKER"><Button size="lg" className="w-full sm:w-auto">{t("ctaBand.worker")}</Button></Link>
            <Link href="/register?role=EMPLOYER_OWNER"><Button size="lg" variant="outline" className="w-full sm:w-auto">{t("ctaBand.employer")}</Button></Link>
            <Link href="/register?role=CUSTOMER"><Button size="lg" variant="outline" className="w-full sm:w-auto">{t("ctaBand.customer")}</Button></Link>
          </div>
          <div className="tibeb mx-auto mt-10 max-w-md" aria-hidden="true" />
          <p className="mt-4 text-xs text-muted">{t("common.matchDisclaimer")}</p>
        </div>
      </section>
    </div>
  );
}
