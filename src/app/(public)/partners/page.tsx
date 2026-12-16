import type { Metadata } from "next";
import { BarChart3, Coins, Landmark, Rocket, Sprout } from "lucide-react";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { getFees } from "@/lib/fees";
import { Badge, Card, SectionHeading } from "@/components/ui/primitives";
import { LeadForm } from "@/components/site/lead-form";
import { getSectionTaglines } from "@/lib/experience";
import { TaglineBand } from "@/components/site/tagline-band";

export async function generateMetadata(): Promise<Metadata> {
  const taglines = await getSectionTaglines();
  return {
    title: "Investors & Partners",
    description: `${taglines.investors.en} · ${taglines.investors.am} — Partner with Tatari — investors, NGOs, government bodies and institutions building Ethiopia's skilled-workforce infrastructure. Real traction metrics only.`,
    alternates: { canonical: "/partners" },
  };
}

export const dynamic = "force-dynamic";

export default async function PartnersPage() {
  const d = getDictionary(await getLocale());
  const p = d.partners;
  const taglines = await getSectionTaglines();
  const fees = await getFees();

  const cards = [
    { icon: Sprout, title: p.problemTitle, body: p.problemBody },
    { icon: Rocket, title: p.productTitle, body: p.productBody },
    { icon: Coins, title: p.modelTitle, body: p.modelBody },
    { icon: Landmark, title: p.gtmTitle, body: p.gtmBody },
  ];

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-4xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-gold">
          <BarChart3 className="size-3.5" aria-hidden="true" /> {d.nav.partners}
        </span>
        <h1 className="mt-5 font-display text-balance text-4xl font-bold sm:text-6xl">{p.title}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{p.subtitle}</p>
        <div className="mt-1 flex justify-center"><TaglineBand tagline={taglines.investors} /></div>
        <div className="mt-2 flex justify-center"><TaglineBand tagline={taglines.agents} /></div>
      </section>

      <section className="mx-auto mt-16 grid max-w-6xl gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <Card key={c.title}>
            <span className="grid size-11 place-items-center rounded-xl bg-gold-soft text-gold">
              <c.icon className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold">{c.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{c.body}</p>
          </Card>
        ))}
      </section>

      <section className="mx-auto mt-16 max-w-4xl">
        <SectionHeading title={p.tractionTitle} />
        <div className="rounded-2xl border border-line bg-surface/70 p-8 text-center">
          <Badge tone="gold">{d.stats.launching}</Badge>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted">{p.tractionBody}</p>
          <p className="mt-4 text-xs text-muted/80">{p.deckNote}</p>
          <p className="mt-6 rounded-xl bg-surface-2 px-4 py-3 text-xs text-muted">
            Business model config: service commission {fees.serviceCommissionPercent}% • employer plans:{" "}
            {fees.employerPlans.map((pl) => `${pl.name} (${pl.priceEtb === 0 ? "free" : `${pl.priceEtb} ETB`})`).join(", ")} — live values, editable by Super Admin.
          </p>
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-3xl">
        <div className="lattice-corner rounded-3xl border border-line bg-surface/70 p-8 sm:p-10">
          <h2 className="font-display text-2xl font-bold">{p.formTitle}</h2>
          <p className="mt-2 text-sm text-muted">{p.formNote}</p>
          <div className="mt-6">
            <LeadForm
              type="PARTNER"
              showOrganization
              typeOptions={[
                { value: "PARTNER", label: p.typeInvestor },
                { value: "CONTACT", label: p.typeNgo },
                { value: "DEMO", label: p.typeInstitution },
                { value: "SUPPORT", label: p.typeOther },
              ]}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
