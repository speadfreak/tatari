"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight, Briefcase, ChevronDown, Handshake, HardHat, HousePlus,
  Paintbrush, Sparkles, Users, Wrench, Zap, Droplets, Hammer, Sprout,
  Flower2, Truck, CarFront, UtensilsCrossed, MonitorSmartphone, Flame,
  Settings, GraduationCap, Phone, QrCode, ShieldCheck, Star, MapPin,
} from "lucide-react";
import { useT } from "@/lib/i18n";
import { CATEGORIES } from "@/lib/taxonomy";
import { TatariBadge, BadgeRow } from "@/components/site/tatari-badge";
import { SampleBadge, MatchDisclaimer } from "@/components/site/shared";
import { SectionHeading, Button, Card, Badge, EmptyState } from "@/components/ui/primitives";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent, AccordionStyles } from "@/components/ui/accordion";
import { FAQSection } from "@/components/site/faq-section";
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

/** Fixed backdrop that follows the "sunrise-to-sunset work day" scroll metaphor. */
function SunriseBackdrop() {
  const { scrollYProgress } = useScroll();
  const dawn = "#0B0D0C";
  const midday = "#16130A";
  const dusk = "#0D0B10";
  const backgroundColor = useTransform(scrollYProgress, [0, 0.35, 0.7, 1], [dawn, midday, midday, dusk]);
  const glowOpacity = useTransform(scrollYProgress, [0, 0.35, 0.7, 1], [0.12, 0.22, 0.16, 0.08]);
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

export function HomeClient({
  dbReady,
  demoData,
  stats,
  featuredJobs,
  featuredWorkers,
}: {
  dbReady: boolean;
  demoData: boolean;
  stats: Stats;
  featuredJobs: FeaturedJob[];
  featuredWorkers: FeaturedWorker[];
}) {
  const t = useT();
  const { scrollYProgress } = useScroll();

  return (
    <div className="relative">
      <SunriseBackdrop />
      <AccordionStyles />

      {/* ============ HERO ============ */}
      <section className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-4 pt-24 text-center sm:px-6">
        <Dust />
        <div className="relative z-10 flex max-w-4xl flex-col items-center gap-6">
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-gold"
          >
            <Sparkles className="size-3.5" aria-hidden="true" />
            {t("hero.eyebrow")}
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08 }}
            className="font-display text-balance text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl"
          >
            {t("hero.title1")}{" "}
            <span className="bg-gradient-to-r from-gold via-gold to-gold-deep bg-clip-text text-transparent">
              {t("hero.title2")}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18 }}
            className="font-ethiopic text-xl text-gold/90"
            lang="am"
          >
            {t("hero.titleAm")}
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.26 }}
            className="max-w-2xl text-pretty text-base leading-relaxed text-muted sm:text-lg"
          >
            {t("hero.subtitle")}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.34 }}
            className="flex w-full flex-col items-center gap-3 sm:flex-row sm:justify-center"
          >
            <Link href="/register?role=WORKER"><Button size="lg" className="w-full sm:w-auto">{t("hero.ctaWork")} <ArrowRight /></Button></Link>
            <Link href="/business"><Button size="lg" variant="outline" className="w-full sm:w-auto">{t("hero.ctaHire")} <ArrowRight /></Button></Link>
            <Link href="/services"><Button size="lg" variant="outline" className="w-full sm:w-auto">{t("hero.ctaService")} <ArrowRight /></Button></Link>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="flex items-center gap-2 text-xs text-muted"
          >
            <ShieldCheck className="size-3.5 text-green" aria-hidden="true" />
            {t("hero.badgeNote")}
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="absolute bottom-8 flex flex-col items-center gap-1.5 text-xs text-muted"
        >
          {t("hero.scrollCue")}
          <motion.span animate={{ y: [0, 7, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}>
            <ChevronDown className="size-4 text-gold" aria-hidden="true" />
          </motion.span>
        </motion.div>
      </section>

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
            <blockquote className="rounded-2xl border-s-2 border-gold bg-surface/70 p-5 font-ethiopic text-sm leading-relaxed text-ink/90">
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

      {/* ============ HOW IT WORKS ============ */}
      <section className="relative px-4 py-24 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <SectionHeading eyebrow={t("how.eyebrow")} title={t("how.title")} />
          <Tabs defaultValue="workers" className="mx-auto max-w-4xl">
            <TabsList className="w-full justify-center sm:w-auto">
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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {CATEGORIES.map((c, i) => {
              const Icon = CAT_ICONS[c.icon] ?? Wrench;
              return (
                <motion.div
                  key={c.slug}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.4, delay: (i % 5) * 0.05 }}
                  className="group relative overflow-hidden rounded-2xl border border-line bg-surface/70 p-4 transition-colors hover:border-gold/50"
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

      {/* ============ LIVE STATS ============ */}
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
                <p className="font-display text-4xl font-bold text-gold sm:text-5xl">{n.toLocaleString()}</p>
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

/* Re-export icons used by sub-components */
export { GraduationCap, Phone, Star, HousePlus };
