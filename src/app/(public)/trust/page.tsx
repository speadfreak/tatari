import type { Metadata } from "next";
import Link from "next/link";
import { AlertOctagon, BadgeCheck, Flag, HeartHandshake, Lock, ShieldCheck } from "lucide-react";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Card, SectionHeading } from "@/components/ui/primitives";
import { BadgeRow } from "@/components/site/tatari-badge";
import { getSectionTaglines } from "@/lib/experience";
import { TaglineBand } from "@/components/site/tagline-band";

export async function generateMetadata(): Promise<Metadata> {
  const taglines = await getSectionTaglines();
  return {
    title: "Trust & Safety",
    description: `${taglines.verified.en} · ${taglines.verified.am} — How Tatari verification works, how reviews stay honest, how to report problems, and our prohibited conduct rules.`,
    alternates: { canonical: "/trust" },
  };
}

export default async function TrustPage() {
  const d = getDictionary(await getLocale());
  const p = d.trust;
  const taglines = await getSectionTaglines();

  const sections = [
    { icon: BadgeCheck, title: p.verifyTitle, body: p.verifyBody },
    { icon: HeartHandshake, title: p.reviewsTitle, body: p.reviewsBody },
    { icon: Flag, title: p.reportTitle, body: p.reportBody },
    { icon: Lock, title: p.privacyTitle, body: p.privacyBody },
  ];

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-4xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-green/40 bg-green-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-green">
          <ShieldCheck className="size-3.5" aria-hidden="true" /> {d.nav.trust}
        </span>
        <h1 className="mt-5 font-display text-balance text-4xl font-bold sm:text-6xl">{p.title}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{p.subtitle}</p>
        <div className="mt-1 flex justify-center"><TaglineBand tagline={taglines.verified} /></div>
      </section>

      <section className="mx-auto mt-16 grid max-w-6xl gap-4 sm:grid-cols-2">
        {sections.map((s) => (
          <Card key={s.title}>
            <span className="grid size-11 place-items-center rounded-xl bg-gold-soft text-gold">
              <s.icon className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold">{s.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
          </Card>
        ))}
      </section>

      <section className="mx-auto mt-20 max-w-6xl">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading title={p.verifyTitle} align="start" />
            <BadgeRow level={4} />
          </div>
          <div className="space-y-8">
            <div>
              <h2 className="font-display text-xl font-bold">{p.safetyWorkersTitle}</h2>
              <ul className="mt-3 space-y-2">
                {p.safetyWorkers.map((s, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-green" aria-hidden="true" /> {s}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-display text-xl font-bold">{p.prohibitedTitle}</h2>
              <ul className="mt-3 space-y-2">
                {p.prohibited.map((s, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed text-muted">
                    <AlertOctagon className="mt-0.5 size-4 shrink-0 text-red" aria-hidden="true" /> {s}
                  </li>
                ))}
              </ul>
            </div>
            <Link href="/contact" className="inline-flex items-center gap-2 text-sm font-medium text-gold hover:underline">
              {d.contact.reportTitle} →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
