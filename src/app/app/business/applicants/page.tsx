import { prisma, safeDb } from "@/lib/db";
import { requireDashboardUser } from "../../guard";
import { updateApplicationStatusAction } from "@/actions/jobs";
import { Avatar, Badge, Card, EmptyState } from "@/components/ui/primitives";
import { MatchDisclaimer, SampleBadge } from "@/components/site/shared";
import { formatDate, formatMoney } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";

const PIPELINE: { key: string; label: string; next: { status: string; label: string }[] }[] = [
  { key: "APPLIED", label: "Applied", next: [{ status: "SHORTLISTED", label: "Shortlist" }, { status: "REJECTED", label: "Reject" }] },
  { key: "SHORTLISTED", label: "Shortlisted", next: [{ status: "INTERVIEWING", label: "Interview" }, { status: "SKILLS_TESTED", label: "Skills check" }, { status: "REJECTED", label: "Reject" }] },
  { key: "INTERVIEWING", label: "Interviewing", next: [{ status: "SKILLS_TESTED", label: "Skills check" }, { status: "OFFERED", label: "Offer" }, { status: "REJECTED", label: "Reject" }] },
  { key: "SKILLS_TESTED", label: "Skills tested", next: [{ status: "OFFERED", label: "Offer" }, { status: "REJECTED", label: "Reject" }] },
  { key: "OFFERED", label: "Offered", next: [{ status: "HIRED", label: "Hire" }, { status: "REJECTED", label: "Reject" }] },
  { key: "HIRED", label: "Hired", next: [] },
];

export default async function ApplicantsPage({ searchParams }: { searchParams: Promise<{ job?: string }> }) {
  const user = await requireDashboardUser(["EMPLOYER_OWNER"]);
  const { job: jobId } = await searchParams;

  const myJobs = (await safeDb(() => prisma.job.findMany({ where: { postedById: user.id }, orderBy: { createdAt: "desc" } }))) ?? [];
  if (!myJobs.length) {
    return (
      <EmptyState
        title="No jobs yet"
        body="Post a job first — applicants appear here in a transparent pipeline."
        action={<Link href="/app/business/post" className="rounded-full bg-gold px-5 py-2 text-sm font-medium text-[#171105]">Post a job</Link>}
      />
    );
  }
  const selectedJob = myJobs.find((j) => j.id === jobId) ?? myJobs[0];

  const applications = (await safeDb(() =>
    prisma.application.findMany({
      where: { jobId: selectedJob.id },
      include: { worker: { include: { workerProfile: true } } },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    }),
  )) ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {myJobs.map((j) => (
          <Link
            key={j.id}
            href={`/app/business/applicants?job=${j.id}`}
            className={`rounded-full border px-4 py-2 text-xs ${j.id === selectedJob.id ? "border-gold bg-gold-soft text-gold" : "border-line text-muted hover:border-gold"}`}
          >
            {j.title.slice(0, 40)}…
          </Link>
        ))}
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-semibold">{selectedJob.title}</p>
          <Badge tone="muted">{selectedJob.jobType.toLowerCase()}</Badge>
          <Badge tone="gold">{formatMoney(selectedJob.payMin)}{selectedJob.payMax ? `–${formatMoney(selectedJob.payMax)}` : ""} / {selectedJob.payPeriod?.toLowerCase() ?? "day"}</Badge>
          <Badge tone="muted">{applications.length} applicants</Badge>
        </div>
      </Card>

      {applications.length === 0 ? (
        <EmptyState title="No applicants yet" body="Share your job link or wait — matching workers are notified when the board updates." />
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {applications.map((a) => {
              const stage = PIPELINE.find((p) => p.key === a.status);
              const reasons = a.matchReasons ? (JSON.parse(a.matchReasons) as string[]) : [];
              return (
                <div key={a.id} className="lattice-corner rounded-2xl border border-line bg-surface/70 p-5">
                  <div className="flex items-center gap-3">
                    <Avatar name={a.worker.name} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 truncate text-sm font-semibold">
                        {a.worker.name} {a.worker.isSample && <SampleBadge />}
                      </p>
                      <p className="truncate text-xs text-muted">{a.worker.workerProfile?.headline ?? "Worker"}</p>
                    </div>
                    <Badge tone="gold" className="ms-auto">{Math.round(a.matchScore ?? 0)}%</Badge>
                  </div>
                  {a.message && <p className="mt-2 line-clamp-2 text-xs text-muted">“{a.message}”</p>}
                  {reasons.length > 0 && (
                    <details className="mt-2 rounded-lg bg-surface-2 p-2.5">
                      <summary className="cursor-pointer text-[11px] font-medium text-gold">Why this match?</summary>
                      <ul className="mt-1.5 space-y-0.5">
                        {reasons.map((r, i) => (
                          <li key={i} className="text-[10px] text-muted">• {r}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <Badge tone="muted">{stage?.label ?? a.status.toLowerCase()}</Badge>
                    <span className="text-[10px] text-muted">{formatDate(a.createdAt)}</span>
                  </div>
                  {stage && stage.next.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {stage.next.map((n) => (
                        <form key={n.status} action={updateApplicationStatusAction}>
                          <input type="hidden" name="applicationId" value={a.id} />
                          <input type="hidden" name="status" value={n.status} />
                          <button
                            className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                              n.status === "REJECTED"
                                ? "border border-red/40 bg-red-soft text-red"
                                : n.status === "HIRED"
                                  ? "bg-green text-[#04120a]"
                                  : "border border-line text-ink hover:border-gold hover:text-gold"
                            }`}
                          >
                            {n.label}
                          </button>
                        </form>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <MatchDisclaimer />
        </>
      )}
    </div>
  );
}
