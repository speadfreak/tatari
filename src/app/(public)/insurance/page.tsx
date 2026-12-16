import type { Metadata } from "next";
import Link from "next/link";
import { Handshake, ShieldCheck } from "lucide-react";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Card, EmptyState } from "@/components/ui/primitives";
import { INSURANCE_DISCLAIMER_AM, INSURANCE_DISCLAIMER_EN } from "@/lib/safety/content";
import { ReferralForm } from "@/components/app/insurance-referral";

export const metadata: Metadata = {
  title: "Insurance — referrals only",
  description:
    "Tatari does not provide insurance. We connect workers and employers to independent insurance partners. Any policy is sold and serviced by that partner.",
  alternates: { canonical: "/insurance" },
};

export const dynamic = "force-dynamic";

export default async function InsurancePage() {
  const d = getDictionary(await getLocale());
  const am = (await getLocale()) === "am";
  const user = await getSessionUser();

  const partners = await safeDb(() =>
    prisma.insurancePartner.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, servicesNote: true, areasNote: true, contactNote: true },
    }),
  );

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-4xl text-center">
        <h1 className="font-display text-balance text-4xl font-bold sm:text-6xl">
          {d.insurance.title} <span className="text-gold">· ኢንሹራንስ</span>
        </h1>
        <div className="mx-auto mt-5 max-w-2xl rounded-2xl border border-red/30 bg-red-soft/60 px-5 py-4">
          <p className="font-semibold">{am ? "ታታሪ ኢንሹራንስ አያቀርብም።" : "Tatari does not provide insurance."}</p>
          <p className="mt-1 text-sm leading-relaxed text-foreground/85">{am ? INSURANCE_DISCLAIMER_AM : INSURANCE_DISCLAIMER_EN}</p>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-4xl grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <ShieldCheck className="size-5 text-green" aria-hidden="true" />
          <h3 className="mt-3 font-display font-semibold">{d.insurance.whatTitle}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{d.insurance.whatBody}</p>
        </Card>
        <Card className="p-5">
          <Handshake className="size-5 text-gold" aria-hidden="true" />
          <h3 className="mt-3 font-display font-semibold">{d.insurance.howTitle}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{d.insurance.howBody}</p>
        </Card>
        <Card className="p-5">
          <h3 className="mt-3 font-display font-semibold">{d.insurance.freeTitle}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{d.insurance.freeBody}</p>
        </Card>
      </section>

      <section className="mx-auto mt-12 max-w-5xl">
        <h2 className="font-display text-2xl font-bold">{d.insurance.partnersTitle}</h2>
        <p className="mt-1 text-sm text-muted">{d.insurance.partnersNote}</p>
        {(partners ?? []).length === 0 ? (
          <div className="mt-4">
            <EmptyState title={d.insurance.noPartnersTitle} body={d.insurance.noPartnersBody} />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {(partners ?? []).map((p) => (
              <Card key={p.id} className="p-5">
                <h3 className="font-display text-lg font-semibold">{p.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{p.servicesNote}</p>
                <p className="mt-2 text-xs text-muted/80">{p.areasNote}</p>
                <p className="mt-2 text-xs font-semibold">{p.contactNote}</p>
                {user ? (
                  <ReferralForm partnerId={p.id} partnerName={p.name} />
                ) : (
                  <p className="mt-3 text-xs text-muted">
                    <Link href="/login" className="font-semibold text-gold underline">{d.common.login}</Link> — {d.insurance.loginToRefer}
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto mt-10 max-w-3xl">
        <p className="text-center text-xs leading-relaxed text-muted">{d.insurance.legalNote}</p>
      </section>
    </div>
  );
}
