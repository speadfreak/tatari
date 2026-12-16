import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, ClipboardList, FileCheck2, GitBranch, ShieldCheck, UsersRound } from "lucide-react";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Button, Card, SectionHeading } from "@/components/ui/primitives";
import { LeadForm } from "@/components/site/lead-form";
import { HonestNote } from "@/components/site/shared";
import { StickyCTA } from "@/components/phone/sticky-cta";
import { getSectionTaglines } from "@/lib/experience";
import { TaglineBand } from "@/components/site/tagline-band";
import { flags } from "@/lib/flags";

export async function generateMetadata(): Promise<Metadata> {
  const taglines = await getSectionTaglines();
  return {
    title: "For Business — hire verified talent at scale",
    description: `${taglines.employers.en} · ${taglines.employers.am} — Post jobs, request crews, run skills checks and manage your workforce pipeline on Tatari. Transparent pricing, verified employers, real records.`,
    alternates: { canonical: "/business" },
  };
}

export default async function BusinessPage() {
  const d = getDictionary(await getLocale());
  const p = d.businessPage;
  const taglines = await getSectionTaglines();
  const icons = [ClipboardList, GitBranch, UsersRound, FileCheck2, ShieldCheck, Building2];

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-6xl">
        <div className="flex flex-col items-start gap-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-gold">
            <Building2 className="size-3.5" aria-hidden="true" /> For business
          </span>
          <h1 className="font-display text-balance text-4xl font-bold sm:text-6xl">{p.title}</h1>
          <p className="max-w-2xl text-lg text-muted">{p.subtitle}</p>
          <TaglineBand tagline={taglines.employers} />
          <div className="flex flex-wrap gap-3">
            <Link href="/register?role=EMPLOYER_OWNER"><Button size="lg">{p.postCta} <ArrowRight /></Button></Link>
            <Link href="#demo"><Button size="lg" variant="outline">{p.teamCta}</Button></Link>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-6xl">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {p.benefits.map((b, i) => {
            const Icon = icons[i % icons.length];
            return (
              <Card key={b.t}>
                <span className="grid size-11 place-items-center rounded-xl bg-gold-soft text-gold">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold">{b.t}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{b.d}</p>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-6xl">
        <SectionHeading title={d.how.title} />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {d.how.stepsBusinesses.map((s, i) => (
            <li key={i} className="lattice-corner rounded-2xl border border-line bg-surface/70 p-5">
              <span className="font-display text-3xl font-bold text-gold/50">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 font-semibold">{s.t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="demo" className="mx-auto mt-24 max-w-4xl scroll-mt-24">
        <div className="lattice-corner rounded-3xl border border-line bg-surface/70 p-8 sm:p-10">
          <h2 className="font-display text-2xl font-bold sm:text-3xl">{p.demoTitle}</h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{p.demoBody}</p>
          <div className="mt-6">
            <LeadForm type="DEMO" showOrganization />
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-4xl">
        {!flags.payments && (
          <HonestNote>
            Online payments and subscriptions are not connected yet — plans and fees are documented transparently on the pricing page, and no payment will be simulated. See {d.pricing.comingSoonNote}
          </HonestNote>
        )}
      </section>
      <StickyCTA actions={[{ label: p.postCta, href: '/app/business/post', primary: true }, { label: p.teamCta, href: '/contact' }]} />
    </div>
  );
}
