import type { Metadata } from "next";
import Link from "next/link";
import { EyeOff, ShieldCheck } from "lucide-react";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Card, EmptyState } from "@/components/ui/primitives";
import { ConsentToggle } from "@/components/app/insights-consent";

export const metadata: Metadata = {
  title: "Labor Insights — anonymized market data",
  description:
    "Consent-gated, k-anonymized labor market statistics for NGOs, government and researchers. Small groups are suppressed, never shown.",
  alternates: { canonical: "/insights" },
};

export const dynamic = "force-dynamic";

export default async function InsightsPage() {
  const d = getDictionary(await getLocale());
  const user = await getSessionUser();

  const snapshots = await safeDb(() =>
    prisma.insightSnapshot.findMany({
      where: { published: true },
      orderBy: { periodEnd: "desc" },
      take: 10,
      select: { id: true, periodStart: true, periodEnd: true, scope: true, metrics: true, k: true, suppressedCells: true, contributingWorkers: true },
    }),
  );

  const consent = user
    ? await safeDb(() =>
        prisma.insightConsent.findUnique({ where: { userId_purpose: { userId: user.id, purpose: "ANON_STATS" } }, select: { granted: true } }),
      )
    : null;

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-4xl text-center">
        <h1 className="font-display text-balance text-4xl font-bold sm:text-6xl">
          {d.insights.title} <span className="text-gold">· የሠራተኛ ግኝቶች</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{d.insights.subtitle}</p>
      </section>

      <section className="mx-auto mt-12 max-w-4xl grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <ShieldCheck className="size-5 text-green" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-semibold">{d.insights.methodTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{d.insights.methodBody}</p>
        </Card>
        <Card className="p-5">
          <EyeOff className="size-5 text-gold" aria-hidden="true" />
          <h2 className="mt-3 font-display text-lg font-semibold">{d.insights.privacyTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{d.insights.privacyBody}</p>
        </Card>
      </section>

      {user ? (
        <section className="mx-auto mt-8 max-w-4xl">
          <ConsentToggle initial={consent?.granted ?? false} />
        </section>
      ) : (
        <section className="mx-auto mt-8 max-w-4xl">
          <Card className="p-5 text-center">
            <p className="text-sm text-muted">{d.insights.loginForConsent}</p>
            <Link href="/login" className="mt-3 inline-block rounded-xl bg-gold px-5 py-2 text-sm font-semibold text-black">{d.common.login}</Link>
          </Card>
        </section>
      )}

      <section className="mx-auto mt-12 max-w-5xl">
        <h2 className="font-display text-2xl font-bold">{d.insights.snapshotsTitle}</h2>
        <p className="mt-1 text-sm text-muted">{d.insights.snapshotsNote}</p>
        {(snapshots ?? []).length === 0 ? (
          <div className="mt-4">
            <EmptyState title={d.insights.noSnapshotsTitle} body={d.insights.noSnapshotsBody} />
          </div>
        ) : (
          <div className="mt-4 grid gap-4">
            {(snapshots ?? []).map((s) => (
              <Card key={s.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-semibold">
                    {new Date(s.periodStart).toISOString().slice(0, 10)} → {new Date(s.periodEnd).toISOString().slice(0, 10)}
                  </h3>
                  <div className="flex gap-2 text-[11px] font-bold uppercase">
                    <span className="rounded-full bg-green-soft px-2 py-0.5 text-green">k = {s.k}</span>
                    <span className="rounded-full bg-black/5 px-2 py-0.5 text-muted">
                      {s.contributingWorkers} {d.insights.contributors}
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-xs text-muted">{d.insights.suppressedNote} {s.suppressedCells}</p>
                <InsightTable metricsJson={s.metrics} />
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto mt-10 max-w-4xl">
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold">{d.insights.partnersTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{d.insights.partnersBody}</p>
          <Link href="/contact" className="mt-3 inline-block rounded-xl border border-black/15 px-4 py-2 text-sm font-semibold">
            {d.insights.contactForAccess}
          </Link>
        </Card>
      </section>
    </div>
  );
}

async function InsightTable({ metricsJson }: { metricsJson: string }) {
  const d = getDictionary(await getLocale());
  let cells: { subCity: string; tradeSlug: string; workers: number; medianDailyPayEtb: number | null; meanExperienceYears: number | null; medianQuickJobsCompleted: number | null }[] = [];
  try {
    cells = JSON.parse(metricsJson) as typeof cells;
  } catch {
    cells = [];
  }
  if (cells.length === 0) return <p className="mt-3 text-sm text-muted">{d.insights.noCells}</p>;
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-96 text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wide text-muted">
            <th className="pb-2">Sub-city</th>
            <th className="pb-2">Trade</th>
            <th className="pb-2 text-right">{d.insights.workers}</th>
            <th className="pb-2 text-right">{d.insights.medianPay}</th>
            <th className="pb-2 text-right">{d.insights.medianJobs}</th>
          </tr>
        </thead>
        <tbody>
          {cells.map((c) => (
            <tr key={`${c.subCity}-${c.tradeSlug}`} className="border-t border-black/5">
              <td className="py-1.5">{c.subCity}</td>
              <td className="py-1.5">{c.tradeSlug}</td>
              <td className="py-1.5 text-right">{c.workers}</td>
              <td className="py-1.5 text-right">{c.medianDailyPayEtb ?? "—"}</td>
              <td className="py-1.5 text-right">{c.medianQuickJobsCompleted ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
