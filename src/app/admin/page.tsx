import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Badge, Card } from "@/components/ui/primitives";
import { AdminCharts } from "@/components/admin/admin-charts";
import { dbUnavailableMessage } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const d = getDictionary("en");

  const kpis = await safeDb(async () => {
    const [
      workers, verified, employers, jobs, applications, bookings, leads, disputes, byRole,
    ] = await Promise.all([
      prisma.workerProfile.count(),
      prisma.user.count({ where: { role: "WORKER", verificationLevel: { gte: 3 } } }),
      prisma.employerOrganization.count(),
      prisma.job.count({ where: { status: "PUBLISHED" } }),
      prisma.application.count(),
      prisma.booking.count(),
      prisma.leadInquiry.count({ where: { status: "NEW" } }),
      prisma.report.count({ where: { status: "OPEN" } }),
      prisma.user.groupBy({ by: ["role"], _count: { role: true } }),
    ]);

    // last 8 weeks activity
    const weeks: { week: string; jobs: number; applications: number; bookings: number }[] = [];
    for (let i = 7; i >= 0; i--) {
      const start = new Date(Date.now() - (i + 1) * 7 * 86400_000);
      const end = new Date(Date.now() - i * 7 * 86400_000);
      const [j, a, b] = await Promise.all([
        prisma.job.count({ where: { createdAt: { gte: start, lt: end } } }),
        prisma.application.count({ where: { createdAt: { gte: start, lt: end } } }),
        prisma.booking.count({ where: { createdAt: { gte: start, lt: end } } }),
      ]);
      weeks.push({ week: `W-${i}`, jobs: j, applications: a, bookings: b });
    }
    return {
      workers, verified, employers, jobs, applications, bookings, leads, disputes,
      byRole: byRole.map((r) => ({ role: r.role.replace("_", " "), count: r._count.role })),
      weeks,
    };
  });

  const kpiList = kpis
    ? [
        [d.admin.kpiWorkers, kpis.workers],
        [d.admin.kpiVerified, kpis.verified],
        [d.admin.kpiEmployers, kpis.employers],
        [d.admin.kpiJobs, kpis.jobs],
        [d.admin.kpiApplications, kpis.applications],
        [d.admin.kpiBookings, kpis.bookings],
        [d.admin.kpiLeads, kpis.leads],
        [d.admin.kpiDisputes, kpis.disputes],
      ] as const
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold">{d.admin.dashboard}</h1>
        <Badge tone="gold">{d.admin.realDataNote}</Badge>
      </div>

      {!isDbConfigured() && (
        <Card className="border-gold/40 bg-gold-soft">
          <p className="text-sm font-medium text-ink">{dbUnavailableMessage()}</p>
        </Card>
      )}

      {kpiList && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {kpiList.map(([label, value]) => (
            <Card key={label} className="p-5">
              <p className="text-[11px] uppercase tracking-wider text-muted">{label}</p>
              <p className="mt-1.5 font-display text-3xl font-bold text-gold">{value.toLocaleString()}</p>
            </Card>
          ))}
        </div>
      )}

      {kpis && <AdminCharts rolesData={kpis.byRole} flowData={kpis.weeks} />}
    </div>
  );
}
