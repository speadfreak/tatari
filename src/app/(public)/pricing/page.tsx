import type { Metadata } from "next";
import { Building2, Calculator, HandCoins, Users } from "lucide-react";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { getFees } from "@/lib/fees";
import { Card, SectionHeading, Badge } from "@/components/ui/primitives";
import { FeeCalculator } from "@/components/site/fee-calculator";
import { HonestNote } from "@/components/site/shared";
import { StickyCTA } from "@/components/phone/sticky-cta";

export const metadata: Metadata = {
  title: "Pricing & transparency — every fee, in plain language",
  description: "Workers: free forever. Employers: clear plans. Customers: a transparent service commission shown before you confirm.",
  alternates: { canonical: "/pricing" },
};

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const d = getDictionary(await getLocale());
  const p = d.pricing;
  const fees = await getFees();

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-4xl text-center">
        <h1 className="font-display text-balance text-4xl font-bold sm:text-6xl">{p.title}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{p.subtitle}</p>
      </section>

      <section className="mx-auto mt-16 max-w-6xl">
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="flex flex-col">
            <span className="grid size-11 place-items-center rounded-xl bg-gold-soft text-gold">
              <Users className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-xl font-semibold">{p.workersTitle}</h2>
            <p className="mt-1 font-display text-3xl font-bold text-green">{p.workersPrice}</p>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{p.workersBody}</p>
            <Badge tone="green" className="mt-4 self-start">{d.common.free} forever</Badge>
          </Card>
          <Card className="flex flex-col">
            <span className="grid size-11 place-items-center rounded-xl bg-gold-soft text-gold">
              <Building2 className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-xl font-semibold">{p.employersTitle}</h2>
            <ul className="mt-3 flex-1 space-y-2.5">
              {fees.employerPlans.map((plan) => (
                <li key={plan.name} className="flex items-center justify-between rounded-xl bg-surface-2 px-4 py-3">
                  <div>
                    <p className="font-medium">{plan.name}</p>
                    <p className="text-xs text-muted">
                      {plan.jobPosts === -1 ? "Unlimited job posts" : `${plan.jobPosts} job posts`}
                      {plan.featured ? " • featured" : ""}
                    </p>
                  </div>
                  <p className="font-display font-bold text-gold">
                    {plan.priceEtb === 0 ? d.common.free : `${plan.priceEtb.toLocaleString()} ${fees.currency}`}
                    {plan.priceEtb > 0 ? p.workersPrice === "" ? "" : "/mo" : ""}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">{p.samplePlansNote}</p>
          </Card>
          <Card className="flex flex-col">
            <span className="grid size-11 place-items-center rounded-xl bg-gold-soft text-gold">
              <HandCoins className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-xl font-semibold">{p.customersTitle}</h2>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{p.customersBody}</p>
            <p className="mt-3 font-display text-2xl font-bold text-gold">
              {fees.serviceCommissionPercent}% <span className="text-sm font-normal text-muted">{p.commissionLabel.toLowerCase()}</span>
            </p>
          </Card>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-4xl">
        <SectionHeading title={p.calculatorTitle} />
        <FeeCalculator percent={fees.serviceCommissionPercent} />
        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-line bg-surface/60 p-5">
          <Calculator className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-muted">{p.comingSoonNote}</p>
        </div>
      </section>
      <StickyCTA actions={[{ label: d.common.register, href: '/register?role=WORKER', primary: true }, { label: d.nav.contact, href: '/contact' }]} />
    </div>
  );
}
