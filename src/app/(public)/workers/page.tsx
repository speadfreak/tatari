import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Briefcase, CalendarCheck, HardHat, Phone, QrCode, ShieldAlert, TrendingUp, Wallet } from "lucide-react";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Button, Card, SectionHeading } from "@/components/ui/primitives";
import { TatariBadge } from "@/components/site/tatari-badge";
import { HonestNote } from "@/components/site/shared";
import { StickyCTA } from "@/components/phone/sticky-cta";
import { getSectionTaglines } from "@/lib/experience";
import { TaglineBand } from "@/components/site/tagline-band";

export async function generateMetadata(): Promise<Metadata> {
  const taglines = await getSectionTaglines();
  return {
    title: "For Workers — find fair work near you",
    description: `${taglines.workers.en} · ${taglines.workers.am} — Register free on Tatari: verified skill identity, daily work board, one-tap apply, earnings record. Free forever for workers in Addis Ababa.`,
    alternates: { canonical: "/workers" },
  };
}

export default async function WorkersPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const p = d.workersPage;
  const taglines = await getSectionTaglines();

  const benefits = [
    { icon: Wallet, t: p.benefits[0].t, body: p.benefits[0].d },
    { icon: BadgeCheck, t: p.benefits[1].t, body: p.benefits[1].d },
    { icon: CalendarCheck, t: p.benefits[2].t, body: p.benefits[2].d },
    { icon: TrendingUp, t: p.benefits[3].t, body: p.benefits[3].d },
    { icon: QrCode, t: p.benefits[4].t, body: p.benefits[4].d },
    { icon: ShieldAlert, t: p.benefits[5].t, body: p.benefits[5].d },
  ];

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-6xl">
        <div className="flex flex-col items-start gap-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-gold">
            <HardHat className="size-3.5" aria-hidden="true" /> For workers
          </span>
          <h1 className="font-display text-balance text-4xl font-bold sm:text-6xl">{p.title}</h1>
          <p className="max-w-2xl text-lg text-muted">{p.subtitle}</p>
          <TaglineBand tagline={taglines.workers} />
          <div className="flex flex-wrap gap-3">
            <Link href="/register?role=WORKER"><Button size="lg">{p.registerCta} <ArrowRight /></Button></Link>
            <Link href="/contact"><Button size="lg" variant="outline"><Phone /> {p.agentCta}</Button></Link>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-6xl">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((b) => (
            <Card key={b.t}>
              <span className="grid size-11 place-items-center rounded-xl bg-gold-soft text-gold">
                <b.icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-display text-lg font-semibold">{b.t}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">{b.body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-24 max-w-6xl">
        <SectionHeading title={p.stepsTitle} />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {d.how.stepsWorkers.map((s, i) => (
            <li key={i} className="lattice-corner rounded-2xl border border-line bg-surface/70 p-5">
              <span className="font-display text-3xl font-bold text-gold/50">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 font-semibold">{s.t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto mt-24 max-w-6xl">
        <div className="grid items-center gap-10 rounded-3xl border border-line bg-surface/60 p-8 lg:grid-cols-2 sm:p-10">
          <div>
            <h2 className="font-display text-2xl font-bold sm:text-3xl">{d.badge.title}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{d.badge.subtitle}</p>
            <Link href="/trust" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gold hover:underline">
              {d.badge.cta} <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            {[0, 1, 2, 3, 4].map((l) => (
              <TatariBadge key={l} level={l} size={56} />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-6xl">
        <HonestNote>
          {p.safetyNote}
        </HonestNote>
        <div className="mt-8 flex flex-col items-center gap-4 rounded-3xl border border-line bg-surface/60 p-10 text-center">
          <Briefcase className="size-8 text-gold" aria-hidden="true" />
          <h2 className="font-display text-2xl font-bold">{d.ctaBand.title}</h2>
          <Link href="/register?role=WORKER"><Button size="lg">{p.registerCta} <ArrowRight /></Button></Link>
        </div>
      </section>
      <StickyCTA actions={[{ label: p.registerCta, href: '/register?role=WORKER', primary: true }, { label: d.nav.browse, href: '/browse/jobs' }]} />
    </div>
  );
}
