import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { moderateJobAction } from "@/actions/admin";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { SampleBadge } from "@/components/site/shared";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminModerationPage() {
  const jobs = (await safeDb(() =>
    prisma.job.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { category: true, postedBy: true, _count: { select: { applications: true } } },
    }),
  )) ?? [];

  const flaggedJobs = jobs.filter((j) => j.status === "FLAGGED");

  // Suspicious-wording scan (transparent, rule-based, anti-exploitation guard)
  const SUSPICIOUS = ["pay fee", "registration fee", "send money", "upfront", "deposit", "training fee"];
  const flaggedWording = jobs.filter((j) => {
    const text = `${j.title} ${j.description}`.toLowerCase();
    return SUSPICIOUS.some((w) => text.includes(w));
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold">Moderation</h1>

      {!isDbConfigured() ? (
        <EmptyState title="Database not connected" body="Connect DATABASE_URL to moderate listings." />
      ) : (
        <>
          {flaggedJobs.length > 0 && (
            <Card className="border-red/40 bg-red-soft">
              <p className="text-sm font-semibold text-red">{flaggedJobs.length} job(s) flagged by users — review first.</p>
            </Card>
          )}
          {flaggedWording.length > 0 && (
            <Card className="border-gold/40 bg-gold-soft">
              <p className="text-sm font-medium text-ink">
                Scanner: {flaggedWording.length} listing(s) contain fee-asking wording — check for exploitation (workers must never be charged).
              </p>
            </Card>
          )}

          <ul className="space-y-2">
            {jobs.map((j) => (
              <li key={j.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface/70 p-4">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {j.title} {j.isSample && <SampleBadge />}
                  </p>
                  <p className="text-xs text-muted">
                    {j.category.nameEn} • {j.postedBy.name} • {formatDate(j.createdAt)} • {j._count.applications} applicants
                  </p>
                </div>
                <Badge tone={j.status === "PUBLISHED" ? "green" : j.status === "FLAGGED" ? "red" : "muted"} className="ms-auto">
                  {j.status.toLowerCase()}
                </Badge>
                <div className="flex gap-1.5">
                  {(["PUBLISHED", "PAUSED", "FLAGGED", "CLOSED"] as const)
                    .filter((s) => s !== j.status)
                    .map((s) => (
                      <form key={s} action={moderateJobAction}>
                        <input type="hidden" name="jobId" value={j.id} />
                        <input type="hidden" name="status" value={s} />
                        <button className="rounded-full border border-line px-3 py-1.5 text-[11px] text-muted hover:border-gold hover:text-gold">
                          {s.toLowerCase()}
                        </button>
                      </form>
                    ))}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
