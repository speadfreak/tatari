import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { Card } from "@/components/ui/primitives";
import { GenerateSnapshotForm, PublishToggle } from "@/components/admin/insights-admin";
import { DEFAULT_K } from "@/lib/insights/kanonymity";

export const dynamic = "force-dynamic";

export default async function AdminInsightsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=admin");
  if (!can(user.role, "admin.settings")) redirect("/admin");

  const [snapshots, consentCount, totalWorkers] = await Promise.all([
    safeDb(() =>
      prisma.insightSnapshot.findMany({ orderBy: { createdAt: "desc" }, take: 20, select: { id: true, periodStart: true, periodEnd: true, scopeHash: true, k: true, suppressedCells: true, contributingWorkers: true, published: true, createdAt: true, metrics: true } }),
    ),
    safeDb(() => prisma.insightConsent.count({ where: { purpose: "ANON_STATS", granted: true, revokedAt: null } })),
    safeDb(() => prisma.workerProfile.count()),
  ]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Labor Insights ops</h1>
        <p className="mt-1 text-sm text-muted">
          k-anonymity enforced at generation. Default k = {DEFAULT_K}. Only consented workers are ever included.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Consented workers" value={String(consentCount ?? 0)} />
        <Stat label="Worker profiles" value={String(totalWorkers ?? 0)} />
        <Stat label="Snapshots" value={String(snapshots?.length ?? 0)} />
      </section>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Generate snapshot</h2>
        <GenerateSnapshotForm defaultK={DEFAULT_K} />
        <p className="mt-2 text-xs text-muted">
          Cells with fewer than k contributors are suppressed entirely. A snapshot is built from consented, active workers only.
        </p>
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Snapshots</h2>
        <div className="mt-4 grid gap-3">
          {(snapshots ?? []).length === 0 ? (
            <p className="text-sm text-muted">No snapshots yet.</p>
          ) : (
            (snapshots ?? []).map((s) => (
              <div key={s.id} className="rounded-2xl border border-black/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">
                    {new Date(s.periodStart).toISOString().slice(0, 10)} → {new Date(s.periodEnd).toISOString().slice(0, 10)} · {s.scopeHash}
                  </p>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${s.published ? "bg-green-soft text-green" : "bg-black/5 text-muted"}`}>
                    {s.published ? "published" : "draft"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">
                  k={s.k} · {s.contributingWorkers} workers · {s.suppressedCells} suppressed cells
                </p>
                <PublishToggle id={s.id} published={s.published} />
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-black/10 p-4">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold">{value}</p>
    </div>
  );
}
