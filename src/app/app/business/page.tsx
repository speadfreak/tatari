import Link from "next/link";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { requireDashboardUser } from "../guard";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { SampleBadge } from "@/components/site/shared";
import { closeJobAction } from "@/actions/jobs";
import { formatDate, formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BusinessDashboard() {
  const user = await requireDashboardUser(["EMPLOYER_OWNER"]);
  const org = await safeDb(() => prisma.employerOrganization.findFirst({ where: { ownerId: user.id }, include: { category: true } }));
  const jobs = await safeDb(() =>
    prisma.job.findMany({
      where: { postedById: user.id },
      orderBy: { createdAt: "desc" },
      include: { category: true, _count: { select: { applications: true } } },
    }),
  );
  const totalApplicants = (jobs ?? []).reduce((s, j) => s + j._count.applications, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <p className="text-xs uppercase tracking-widest text-muted">Organization</p>
          <p className="mt-2 font-display text-lg font-bold">{org?.name ?? "Not set up"}</p>
          <p className="mt-1 text-xs text-muted">{org?.category?.nameEn ?? "—"} • {org?.subCity ?? "Addis Ababa"}</p>
          <Badge tone={org?.verified ? "green" : "muted"} className="mt-3">
            {org?.verified ? "Employer verified" : "Verification pending"}
          </Badge>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-widest text-muted">My jobs</p>
          <p className="mt-2 font-display text-3xl font-bold text-gold">{jobs?.length ?? 0}</p>
          <p className="mt-1 text-xs text-muted">{(jobs ?? []).filter((j) => j.status === "PUBLISHED").length} published</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-widest text-muted">Applicants</p>
          <p className="mt-2 font-display text-3xl font-bold text-gold">{totalApplicants}</p>
          <p className="mt-1 text-xs text-muted">across all jobs</p>
        </Card>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">My jobs</h2>
          <Link href="/app/business/post" className="rounded-full bg-gold px-5 py-2 text-sm font-medium text-[#171105]">
            + Post a job
          </Link>
        </div>
        {!isDbConfigured() || !jobs || jobs.length === 0 ? (
          <EmptyState
            title="No jobs yet"
            body="Post your first opportunity — workers see it instantly on the board and in their recommendations."
            action={<Link href="/app/business/post" className="rounded-full bg-gold px-5 py-2 text-sm font-medium text-[#171105]">Post a job</Link>}
          />
        ) : (
          <ul className="space-y-3">
            {jobs.map((j) => (
              <li key={j.id} className="rounded-2xl border border-line bg-surface/70 p-5">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-medium">
                      {j.title} {j.isSample && <SampleBadge />}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {j.category.nameEn} • {formatDate(j.createdAt)} • {formatMoney(j.payMin)}{j.payMax ? `–${formatMoney(j.payMax)}` : ""} / {j.payPeriod?.toLowerCase() ?? "day"} • {j.workersNeeded} needed
                    </p>
                  </div>
                  <div className="ms-auto flex items-center gap-2">
                    <Badge tone={j.status === "PUBLISHED" ? "green" : j.status === "FLAGGED" ? "red" : "muted"}>{j.status.toLowerCase()}</Badge>
                    <Badge tone="gold">{j._count.applications} applicants</Badge>
                    {j.status === "PUBLISHED" && (
                      <form action={closeJobAction}>
                        <input type="hidden" name="jobId" value={j.id} />
                        <button className="rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:border-red hover:text-red">Close</button>
                      </form>
                    )}
                  </div>
                </div>
                <Link href={`/app/business/applicants?job=${j.id}`} className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-gold hover:underline">
                  Manage pipeline →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
