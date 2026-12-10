import type { Metadata } from "next";
import { Compass, HeartHandshake, Map, Scale, Sun } from "lucide-react";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Card, SectionHeading, Separator } from "@/components/ui/primitives";
import { LogoMark } from "@/components/site/logo";

export const metadata: Metadata = {
  title: "Our story — from the roadside, with respect",
  description: "Why Tatari exists: the founder saw skilled people waiting by the roadside for work — and built a marketplace that turns skills into opportunities.",
  alternates: { canonical: "/about" },
};

const ROADMAP = [
  { phase: "Now", text: "Public launch: workers, employers and customers in Addis Ababa with verification, jobs, bookings and a full admin panel." },
  { phase: "Next", text: "Skills Check banks per trade, Tatari Agents rollout, daily work board expansion across all 11 sub-cities." },
  { phase: "Then", text: "Verified payment providers (Telebirr, Chapa), SMS OTP login, realtime messaging, offline-tolerant PWA sync." },
  { phase: "Later", text: "More Ethiopian languages, Android app wrap, programmatic SEO pages from real listings, investor metrics dashboard." },
];

export default async function AboutPage() {
  const d = getDictionary(await getLocale());
  const a = d.about;
  const valueIcons = [HeartHandshake, Scale, Compass, Map];

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-4xl text-center">
        <LogoMark size={56} className="mx-auto" />
        <h1 className="mt-6 font-display text-balance text-4xl font-bold sm:text-6xl">{a.title}</h1>
        <p className="mx-auto mt-5 max-w-2xl font-display text-lg text-gold">{a.mission}</p>
      </section>

      <section className="mx-auto mt-16 max-w-3xl space-y-5">
        {a.story.map((para, i) => (
          <p key={i} className="text-pretty leading-relaxed text-muted">
            {para}
          </p>
        ))}
        <blockquote className="flex items-center gap-4 rounded-2xl border-s-2 border-gold bg-surface/70 p-5">
          <Sun className="size-8 shrink-0 text-gold" aria-hidden="true" />
          <p className="font-ethiopic text-sm leading-relaxed text-ink/90">{d.problem.quote}</p>
        </blockquote>
      </section>

      <section className="mx-auto mt-24 max-w-6xl">
        <SectionHeading title={a.valuesTitle} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {a.values.map((v, i) => {
            const Icon = valueIcons[i % valueIcons.length];
            return (
              <Card key={v.t}>
                <span className="grid size-11 place-items-center rounded-xl bg-gold-soft text-gold">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold">{v.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{v.d}</p>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-4xl">
        <SectionHeading title={a.roadmapTitle} />
        <ol className="relative space-y-6 border-s border-line ps-6">
          {ROADMAP.map((r) => (
            <li key={r.phase} className="relative">
              <span className="absolute -start-[31px] top-1.5 size-2.5 rounded-full bg-gold" aria-hidden="true" />
              <p className="text-xs font-bold uppercase tracking-widest text-gold">{r.phase}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{r.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto mt-24 max-w-4xl">
        <SectionHeading title={a.teamTitle} />
        <p className="rounded-2xl border border-dashed border-line bg-surface/50 p-8 text-center text-sm text-muted">
          {a.teamEmpty}
        </p>
        <Separator className="my-10" />
        <p className="text-center text-sm text-muted">
          {a.credit} — <span className="text-gold">Joseph James</span>
        </p>
      </section>
    </div>
  );
}
