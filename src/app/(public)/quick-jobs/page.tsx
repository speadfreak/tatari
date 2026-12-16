import type { Metadata } from "next";
import Link from "next/link";
import { openQuickJobsPublic } from "@/actions/quick-jobs";
import { Badge, Card, EmptyState, Button } from "@/components/ui/primitives";
import { Countdown } from "@/components/app/quick/worker-controls";
import { MatchDisclaimer } from "@/components/site/shared";
import { formatMoney } from "@/lib/utils";
import { getDictionary } from "@/lib/i18n/dict-server";
import { getLocale } from "@/lib/i18n/server";
import { getSectionTaglines } from "@/lib/experience";
import { TaglineBand } from "@/components/site/tagline-band";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const taglines = await getSectionTaglines();
  return {
    title: "Quick Jobs — urgent same-day labor",
    description: `${taglines.quickJobs.en} · ${taglines.quickJobs.am} — Post urgent same-day jobs in under a minute. Matched workers nearby are alerted and claim inside a fair window — ranked by distance, skills, verification, reliability and fairness, never speed alone.`,
    alternates: { canonical: "/quick-jobs" },
  };
}

export default async function QuickJobsPublicPage() {
  const d = getDictionary(await getLocale());
  const taglines = await getSectionTaglines();
  const user = await getSessionUser();
  const jobs = await openQuickJobsPublic(9);

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <h1 className="font-display text-4xl font-bold">{d.quickJobs.public.title}</h1>
        <p className="mt-3 max-w-2xl text-muted">{d.quickJobs.public.subtitle}</p>
        <TaglineBand tagline={taglines.quickJobs} />

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={user ? (user.role === "WORKER" || user.role === "AGENT" ? "/app/worker/quick" : "/app/business/quick") : "/register?role=EMPLOYER_OWNER"}>
            <Button>{user && user.role !== "WORKER" && user.role !== "AGENT" ? d.quickJobs.public.ctaEmployer : d.quickJobs.public.ctaWorker}</Button>
          </Link>
          {user && (user.role === "WORKER" || user.role === "AGENT") && (
            <Link href="/app/worker/quick"><Button variant="outline">{d.quickJobs.public.ctaEmployer}</Button></Link>
          )}
        </div>

        <section className="mt-10">
          <h2 className="font-display text-xl font-bold">{d.quickJobs.public.howTitle}</h2>
          <ol className="mt-4 space-y-3">
            {["how1", "how2", "how3", "how4"].map((k, i) => (
              <li key={k} className="flex gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gold text-sm font-bold text-[#171105]">{i + 1}</span>
                <p className="text-sm leading-relaxed text-muted">{(d.quickJobs.public as unknown as Record<string, string>)[k]}</p>
              </li>
            ))}
          </ol>
        </section>

        <Card className="mt-8 p-5">
          <h2 className="font-display text-lg font-bold text-gold">{d.quickJobs.public.safetyTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">{d.quickJobs.public.safetyBody}</p>
        </Card>

        <section className="mt-10">
          <h2 className="font-display text-xl font-bold">{d.quickJobs.public.liveTitle}</h2>
          <div className="mt-4 space-y-3">
            {(!jobs || jobs.length === 0) && (
              <EmptyState title={d.quickJobs.public.liveEmpty} body={d.quickJobs.public.ctaEmployer + " →"} />
            )}
            {(jobs ?? []).map((j) => (
              <Card key={j.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold">
                    <span aria-hidden="true">{j.category.icon}</span> {j.category.nameEn} / {j.category.nameAm} × {j.workersNeeded}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {j.subCity ?? j.city} · {d.quickJobs.start[j.startOption as "NOW"] ?? j.startOption}
                    {j._count.claims > 0 ? ` · ${d.quickJobs.claims.replace("{c}", String(j._count.claims)).replace("{f}", "—")}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-gold">{formatMoney(j.payAmount)} {d.quickJobs.pay[j.payPeriod as "HOUR"] ?? j.payPeriod}</span>
                  {j.claimingUntil && <Countdown until={j.claimingUntil.toISOString()} expiredLabel={d.quickJobs.windowClosed} />}
                </div>
              </Card>
            ))}
          </div>
          <MatchDisclaimer className="mt-4" />
          <p className="mt-2 text-[11px] text-muted">{d.quickJobs.disclaimer}</p>
        </section>
      </div>
    </div>
  );
}
