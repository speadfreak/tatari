import Link from "next/link";
import { BadgeCheck, CalendarCheck2, Coins, Gauge, Sparkles, TrendingUp } from "lucide-react";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { requireDashboardUser } from "../guard";
import { matchWorkerToJob, getMatchingStrategy } from "@/lib/matching";
import { MatchDisclaimer, SampleBadge } from "@/components/site/shared";
import { TatariBadge } from "@/components/site/tatari-badge";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { ApplyButton } from "@/components/app/apply-button";
import { formatMoney, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function WorkerDashboard() {
  const user = await requireDashboardUser(["WORKER", "AGENT"]);
  const profile = await safeDb(() =>
    prisma.workerProfile.findUnique({ where: { userId: user.id }, include: { skills: { include: { skill: true } } } }),
  );

  // Profile strength: honest, computed from filled fields
  const fields = [profile?.headline, profile?.bio, profile?.subCity, profile?.expectedDailyPay, profile?.availability];
  const strength = Math.round(((fields.filter(Boolean).length + (user.verificationLevel > 0 ? 1 : 0)) / (fields.length + 1)) * 100);

  // Transparent matching: rank published jobs for this worker
  const jobs = await safeDb(() =>
    prisma.job.findMany({ where: { status: "PUBLISHED" }, include: { category: true, postedBy: true, org: true }, take: 24, orderBy: { createdAt: "desc" } }),
  );
  const ranked = (jobs ?? [])
    .map((j) => ({
      job: j,
      match: matchWorkerToJob(
        {
          subCity: profile?.subCity,
          radiusKm: profile?.radiusKm,
          experienceYears: profile?.experienceYears,
          expectedDailyPay: profile?.expectedDailyPay,
          availability: profile?.availability,
          verificationLevel: user.verificationLevel,
        },
        { subCity: j.subCity, payMin: j.payMin, payMax: j.payMax, jobType: j.jobType, categorySlug: j.category.slug },
      ),
    }))
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 3);

  const myApplications = await safeDb(() =>
    prisma.application.findMany({
      where: { workerId: user.id },
      include: { job: { include: { category: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  );

  const hired = await safeDb(() =>
    prisma.application.findMany({ where: { workerId: user.id, status: "HIRED" }, include: { job: true }, orderBy: { updatedAt: "desc" } }),
  );
  const earningsTotal = (hired ?? []).reduce((sum, a) => sum + (a.job.payMax ?? a.job.payMin ?? 0), 0);

  const strategyName = getMatchingStrategy().name;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <div className="flex items-center gap-4">
            <TatariBadge level={user.verificationLevel} size={52} />
            <div>
              <p className="text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-muted">{profile?.headline ?? "Complete your profile"}</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <Gauge className="size-5 text-gold" aria-hidden="true" />
            <div className="flex-1">
              <p className="text-xs text-muted">Profile strength</p>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${strength}%` }} />
              </div>
            </div>
            <p className="font-display text-xl font-bold text-gold">{strength}%</p>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <Coins className="size-5 text-gold" aria-hidden="true" />
            <div>
              <p className="text-xs text-muted">Earnings record</p>
              <p className="font-display text-xl font-bold">
                {earningsTotal > 0 ? formatMoney(earningsTotal) : "—"}
              </p>
            </div>
            <Badge tone="muted">{hired?.length ?? 0} placements</Badge>
          </div>
        </Card>
      </div>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="size-4 text-gold" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold">Recommended for you</h2>
          <Badge tone="muted">engine: {strategyName}</Badge>
        </div>
        {!isDbConfigured() || ranked.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="size-8" />}
            title="No recommendations yet"
            body="Complete your profile and skills to unlock transparent matching — recommendations rank jobs by location, pay fit, verification and experience."
            action={<Link href="/app/worker/profile" className="rounded-full bg-gold px-5 py-2 text-sm font-medium text-[#171105]">Edit profile</Link>}
          />
        ) : (
          <>
            <ul className="grid gap-3 lg:grid-cols-3">
              {ranked.map(({ job, match }) => (
                <li key={job.id} className="lattice-corner flex flex-col rounded-2xl border border-line bg-surface/70 p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold leading-snug">{job.title}</h3>
                    {job.isSample && <SampleBadge />}
                  </div>
                  <p className="mt-1 text-xs text-muted">{job.category.nameEn}{job.subCity ? ` • ${job.subCity}` : ""}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Badge tone="gold">{formatMoney(job.payMin)}{job.payMax ? `–${formatMoney(job.payMax)}` : ""} / {job.payPeriod?.toLowerCase() ?? "day"}</Badge>
                    <Badge tone="green">{match.score}% match</Badge>
                  </div>
                  <details className="mt-3 rounded-xl bg-surface-2 p-3">
                    <summary className="cursor-pointer text-xs font-medium text-gold">Why this match?</summary>
                    <ul className="mt-2 space-y-1">
                      {match.reasons.map((r, i) => (
                        <li key={i} className="text-[11px] text-muted">• {r}</li>
                      ))}
                    </ul>
                  </details>
                  <div className="mt-auto pt-4">
                    <ApplyButton jobId={job.id} />
                  </div>
                </li>
              ))}
            </ul>
            <MatchDisclaimer className="mt-4" />
          </>
        )}
      </section>

      <section>
        <h2 className="mb-3 flex items-center gap-2 font-display text-lg font-semibold">
          <TrendingUp className="size-4 text-gold" aria-hidden="true" /> My applications
        </h2>
        {!myApplications || myApplications.length === 0 ? (
          <EmptyState
            icon={<CalendarCheck2 className="size-8" />}
            title="Nothing applied yet"
            body="Open the job board and use one-tap apply — your applications and their status appear here."
            action={<Link href="/browse/jobs" className="rounded-full bg-gold px-5 py-2 text-sm font-medium text-[#171105]">Browse jobs</Link>}
          />
        ) : (
          <ul className="space-y-2">
            {myApplications.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface/70 p-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{a.job.title}</p>
                  <p className="text-xs text-muted">
                    {a.job.category.nameEn} • applied {formatDate(a.createdAt)} • {a.status.toLowerCase()}
                  </p>
                </div>
                <Badge tone={a.status === "HIRED" ? "green" : a.status === "REJECTED" ? "red" : "muted"} className="ms-auto">
                  <BadgeCheck className="size-3" aria-hidden="true" /> {a.status.toLowerCase()}
                </Badge>
                {a.matchScore !== null && <Badge tone="gold">{Math.round(a.matchScore)}%</Badge>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
