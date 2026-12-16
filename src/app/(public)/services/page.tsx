import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarCheck2, FileText, Handshake, MapPin, Search, Star, StarHalf } from "lucide-react";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Button, Card, SectionHeading } from "@/components/ui/primitives";
import { CATEGORIES } from "@/lib/taxonomy";
import { getSectionTaglines } from "@/lib/experience";
import { TaglineBand } from "@/components/site/tagline-band";

export async function generateMetadata(): Promise<Metadata> {
  const taglines = await getSectionTaglines();
  return {
    title: "For Customers — book a verified pro",
    description: `${taglines.customers.en} · ${taglines.customers.am} — Book verified professionals in Addis Ababa: compare quotes, track your booking, confirm completion and review. Honest pricing before you commit.`,
    alternates: { canonical: "/services" },
  };
}

const POPULAR = ["house-cleaning", "residential-wiring", "pipe-fitting", "interior-painting", "mechanics", "childcare"];

export default async function ServicesPage() {
  const d = getDictionary(await getLocale());
  const p = d.servicesPage;
  const taglines = await getSectionTaglines();
  const stepIcons = [FileText, Handshake, CalendarCheck2, Star];

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-6xl">
        <div className="flex flex-col items-start gap-5">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-gold">
            <Handshake className="size-3.5" aria-hidden="true" /> For customers
          </span>
          <h1 className="font-display text-balance text-4xl font-bold sm:text-6xl">{p.title}</h1>
          <p className="max-w-2xl text-lg text-muted">{p.subtitle}</p>
          <TaglineBand tagline={taglines.customers} />
          <div className="flex flex-wrap gap-3">
            <Link href="/browse/professionals"><Button size="lg"><Search /> {p.findCta}</Button></Link>
            <Link href="/register?role=CUSTOMER"><Button size="lg" variant="outline">{d.common.register} <ArrowRight /></Button></Link>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-6xl">
        <SectionHeading title={p.stepsTitle} />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {p.steps.map((s, i) => {
            const Icon = stepIcons[i % stepIcons.length];
            return (
              <li key={i} className="lattice-corner rounded-2xl border border-line bg-surface/70 p-5">
                <span className="grid size-10 place-items-center rounded-xl bg-gold-soft text-gold">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 font-semibold">
                  <span className="text-gold/60">{String(i + 1).padStart(2, "0")} </span>
                  {s.t}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.d}</p>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mx-auto mt-24 max-w-6xl">
        <SectionHeading title={p.popular} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {CATEGORIES.flatMap((c) => c.sub)
            .filter((s) => POPULAR.includes(s.slug))
            .map((s) => (
              <Link
                key={s.slug}
                href={`/browse/professionals?q=${encodeURIComponent(s.en)}`}
                className="group flex items-center justify-between rounded-2xl border border-line bg-surface/70 p-5 transition-colors hover:border-gold/50"
              >
                <div>
                  <p className="font-medium">{s.en}</p>
                  <p className="font-ethiopic text-xs text-muted" lang="am">{s.am}</p>
                </div>
                <ArrowRight className="size-4 text-muted transition-transform group-hover:translate-x-1 group-hover:text-gold" aria-hidden="true" />
              </Link>
            ))}
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-4xl">
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface/60 p-6">
          <MapPin className="mt-1 size-5 shrink-0 text-gold" aria-hidden="true" />
          <div>
            <h2 className="font-display text-lg font-semibold">{d.pricing.calculatorTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{p.commissionNote}</p>
            <Link href="/pricing" className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-gold hover:underline">
              {d.pricing.title} <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
