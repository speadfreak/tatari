import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/db";
import { requireDashboardUser } from "../../guard";
import { getMatcher, type CandidateWorker } from "@/lib/quick-jobs/matcher";
import { getQuickJobConfig } from "@/lib/quick-jobs/config";
import { reliabilityFromProfile } from "@/lib/quick-jobs/reliability";
import { skillSlugsForCategory } from "@/lib/taxonomy";
import { MatchDisclaimer } from "@/components/site/shared";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { AvailabilityToggle, Countdown } from "@/components/app/quick/worker-controls";
import { WorkerJobActions } from "@/components/app/quick/actions";
import { formatMoney } from "@/lib/utils";
import { getDictionary } from "@/lib/i18n/dict-server";
import { getLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function WorkerQuickJobsPage() {
  const user = await requireDashboardUser(["WORKER", "AGENT"]);
  const locale = await getLocale();
  const d = getDictionary(locale);
  const cfg = await getQuickJobConfig();

  const profile = await safeDb(() =>
    prisma.workerProfile.findUnique({ where: { userId: user.id }, include: { skills: { select: { skill: { select: { slug: true } } } } } }),
  );
  if (!profile) redirect("/app/worker/profile");

  const rel = reliabilityFromProfile(profile);
  const mySlugSet = new Set(profile.skills.map((s) => s.skill.slug));

  // Live board — open/claiming jobs, ranked for THIS worker by the same
  // transparent matcher used for alerts (no hidden order).
  const jobs = await safeDb(() =>
    prisma.quickJob.findMany({
      where: { status: { in: ["OPEN", "CLAIMING"] } },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        category: { select: { slug: true, nameEn: true, nameAm: true, icon: true } },
        postedBy: { select: { verificationLevel: true, name: true, createdAt: true } },
        claims: { select: { workerId: true, status: true, worker: { select: { id: true } } } },
      },
    }),
  );

  const board = (jobs ?? [])
    .map((j) => {
      const candidate: CandidateWorker = {
        userId: user.id,
        name: user.name,
        verificationLevel: user.verificationLevel,
        subCity: profile.subCity,
        approxLat: null,
        approxLng: null,
        availableUntil: profile.availableUntil,
        expectedDailyPay: profile.expectedDailyPay,
        experienceYears: profile.experienceYears,
        quickJobsCompleted: profile.quickJobsCompleted,
        quickJobNoShows: profile.quickJobNoShows,
        quickJobCancellations: profile.quickJobCancellations,
        opportunitiesNotified: profile.opportunitiesNotified,
        lastOpportunityAt: profile.lastOpportunityAt,
        ratingAvg: null,
        skillSlugs: profile.skills.map((s) => s.skill.slug),
        hasSkillForCategory: mySlugSet.size === 0 || profile.skills.some((s) => skillSlugsForCategory(j.category.slug).includes(s.skill.slug)),
      };
      const [mine] = getMatcher().rank(j, [candidate], cfg);
      const myClaim = j.claims.find((c) => c.worker.id === user.id);
      return { job: j, match: mine, myClaimStatus: myClaim?.status ?? null };
    })
    .sort((a, b) => (b.match?.score ?? -1) - (a.match?.score ?? -1));

  // My claims + earnings (honest: only confirmed payments count)
  const myClaims = await safeDb(() =>
    prisma.quickJobClaim.findMany({
      where: { OR: [{ workerId: user.id }, { onBehalfOfId: user.id }] },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { job: { include: { category: { select: { nameEn: true, nameAm: true, icon: true } } } } },
    }),
  );
  const payments = await safeDb(() =>
    prisma.quickJobPayment.findMany({ where: { workerId: user.id }, orderBy: { createdAt: "desc" }, take: 10 }),
  );
  const confirmedEarnings = (payments ?? []).filter((p) => p.status === "CONFIRMED").reduce((a, p) => a + p.amountEtb, 0);
  const pendingEarnings = (payments ?? []).filter((p) => p.status !== "CONFIRMED").reduce((a, p) => a + p.amountEtb, 0);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">{d.quickJobs.worker.title}</h1>
        <p className="mt-1 text-sm text-muted">{d.quickJobs.worker.subtitle}</p>
      </header>

      <AvailabilityToggle availableUntil={profile.availableUntil ? profile.availableUntil.toISOString() : null} />

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted">{d.quickJobs.worker.boardTitle}</h2>
          <span className="text-xs text-muted">{d.quickJobs.worker.ranked}</span>
        </div>
        <div className="space-y-3">
          {board.length === 0 && (
            <EmptyState title={d.quickJobs.worker.emptyTitle} body={d.quickJobs.worker.emptyBody} />
          )}
          {board.map(({ job, match, myClaimStatus }) => (
            <Card key={job.id} id={`job-${job.id}`} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">
                    <span aria-hidden="true">{job.category.icon}</span>{" "}
                    {locale === "am" ? job.category.nameAm : job.category.nameEn} × {job.workersNeeded}
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {job.subCity ?? job.city} · {d.quickJobs.start[job.startOption as "NOW"] ?? job.startOption}
                    {match?.distanceKm != null ? ` · ${match.distanceKm} km` : ""}
                    {match?.travelMin != null ? ` (~${match.travelMin} min)` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gold">
                    {formatMoney(job.payAmount)} <span className="text-xs font-medium">{d.quickJobs.pay[job.payPeriod as "HOUR"] ?? job.payPeriod}</span>
                  </p>
                  {job.claimingUntil && (job.status === "OPEN" || job.status === "CLAIMING") && (
                    <Countdown until={job.claimingUntil.toISOString()} expiredLabel={d.quickJobs.windowClosed} />
                  )}
                </div>
              </div>

              {job.note && <p className="mt-2 line-clamp-2 text-sm text-muted">{job.note}</p>}

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge tone="muted">{d.trust.levelShort.replace("{n}", String(job.postedBy.verificationLevel))}</Badge>
                {job.toolsProvided && <Badge tone="green">{d.quickJobs.toolsProvided}</Badge>}
                {job.postedBy.createdAt.getTime() > Date.now() - 30 * 86400_000 && (
                  <Badge tone="muted">{d.quickJobs.newEmployer}</Badge>
                )}
                {match?.fairnessApplied && <Badge tone="gold">{d.quickJobs.fairness}</Badge>}
                {match && <Badge tone="muted">{d.quickJobs.matchScore.replace("{s}", String(match.score))}</Badge>}
              </div>

              {match && match.reasons.length > 0 && (
                <p className="mt-2 text-xs text-muted">
                  <span className="font-semibold text-gold">{d.quickJobs.why}:</span>{" "}
                  {match.reasons.slice(0, 3).map((r) => renderReason(r, d)).join(" · ")}
                </p>
              )}
              {rel.level === "LIMITED" && <p className="mt-2 text-xs text-red">{d.reliability.limitedHint}</p>}

              <div className="mt-3">
                <WorkerJobActions jobId={job.id} status={job.status} myClaimStatus={myClaimStatus} startOption={job.startOption} />
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">{d.quickJobs.worker.myClaims}</h2>
        <div className="space-y-2">
          {(myClaims ?? []).map((c) => (
            <Card key={c.id} className="flex items-center justify-between gap-3 p-3.5">
              <div>
                <p className="text-sm font-medium">
                  {c.job.category.icon} {locale === "am" ? c.job.category.nameAm : c.job.category.nameEn} · {formatMoney(c.job.payAmount)}
                </p>
                <p className="text-xs text-muted">{new Date(c.createdAt).toLocaleString(locale === "am" ? "am-ET" : "en-GB")}</p>
              </div>
              <Badge tone={c.status === "CONFIRMED" ? "green" : c.status === "CLAIMED" ? "gold" : "muted"}>{c.status}</Badge>
            </Card>
          ))}
          {(myClaims ?? []).length === 0 && <p className="text-sm text-muted">{d.quickJobs.worker.noClaims}</p>}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">{d.quickJobs.worker.earnings}</h2>
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4">
            <p className="text-xs text-muted">{d.quickJobs.worker.confirmedEarnings}</p>
            <p className="mt-1 font-display text-xl font-bold text-green">{formatMoney(confirmedEarnings)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted">{d.quickJobs.worker.pendingEarnings}</p>
            <p className="mt-1 font-display text-xl font-bold text-gold">{formatMoney(pendingEarnings)}</p>
          </Card>
        </div>
        <p className="mt-2 text-[11px] text-muted">{d.quickJobs.pay.honestNote}</p>
      </section>

      <MatchDisclaimer className="mt-2" />
    </div>
  );
}

/** Renders a matcher reason key with its params, using the dictionary. */
function renderReason(reason: string, d: ReturnType<typeof getDictionary>): string {
  const [key, ...params] = reason.split(":");
  const dict = (d.quickJobs.reasons as Record<string, string> | undefined)?.[key];
  if (!dict) return key;
  return params.reduce((acc, v, i) => acc.replace(`{${i}}`, v), dict);
}
