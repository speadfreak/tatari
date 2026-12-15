import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/primitives";
import { getQuickJobConfig, DEFAULT_QUICK_JOB_CONFIG, type QuickJobConfig } from "@/lib/quick-jobs/config";
import { getUrgencyFeeConfig, DEFAULT_URGENCY_FEE, type UrgencyFeeConfig } from "@/lib/fees";
import { queueHealth } from "@/lib/notify-queue";
import { QuickJobConfigForm, UrgencyFeeForm, KillSwitch } from "@/components/admin/quick-config-form";
import { getDictionary } from "@/lib/i18n/dict-server";
import { getLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function AdminQuickJobsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=admin");
  if (!can(user.role, "quickjobs.manage")) redirect("/admin");

  const cfg: QuickJobConfig = await getQuickJobConfig();
  const feeCfg: UrgencyFeeConfig = await getUrgencyFeeConfig();
  const queue = await queueHealth();

  // Real operational stats — nothing invented.
  const since30 = new Date(Date.now() - 30 * 86400_000);
  const [posted, filled, cancelled, noShows, openNow, disputes] = await Promise.all([
    safeDb(() => prisma.quickJob.count({ where: { createdAt: { gte: since30 } } })),
    safeDb(() => prisma.quickJob.count({ where: { status: { in: ["CONFIRMED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS", "COMPLETED", "REVIEWED"] }, createdAt: { gte: since30 } } })),
    safeDb(() => prisma.quickJob.count({ where: { status: { in: ["CANCELLED_BY_EMPLOYER", "CANCELLED_BY_WORKER"] }, createdAt: { gte: since30 } } })),
    safeDb(() => prisma.quickJob.count({ where: { status: { in: ["NO_SHOW_WORKER", "NO_SHOW_EMPLOYER"] }, createdAt: { gte: since30 } } })),
    safeDb(() => prisma.quickJob.count({ where: { status: { in: ["OPEN", "CLAIMING"] } } })),
    safeDb(() => prisma.quickJob.count({ where: { status: "DISPUTED" } })),
  ]);
  const fillRate = posted && posted > 0 ? Math.round(((filled ?? 0) / posted) * 100) : 0;
  const d = getDictionary(await getLocale());

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Quick Jobs operations</h1>
        <p className="mt-1 text-sm text-muted">Real numbers from the database. Configuration is editable with change history (audit log).</p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Posted (30d)" value={String(posted ?? 0)} />
        <Stat label="Reached confirmed+" value={String(filled ?? 0)} />
        <Stat label="Fill rate" value={`${fillRate}%`} />
        <Stat label="Open now" value={String(openNow ?? 0)} />
        <Stat label="Cancellations (30d)" value={String(cancelled ?? 0)} />
        <Stat label="No-shows (30d)" value={String(noShows ?? 0)} />
        <Stat label="Disputes open" value={String(disputes ?? 0)} />
        <Stat label="Notify queue" value={`${queue.queued} queued / ${queue.failed} failed`} />
      </section>

      <Card className="p-5">
        <KillSwitch enabled={cfg.killSwitch} />
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Configuration</h2>
        <p className="mt-1 text-xs text-muted">Stored in PlatformSetting (key: quickJobsConfig). Defaults shown from code; changes are audit-logged.</p>
        <QuickJobConfigForm initial={cfg ?? DEFAULT_QUICK_JOB_CONFIG} canManage={can(user.role, "quickjobs.manage")} />
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Urgency fee (employer-side)</h2>
        <p className="mt-1 text-xs text-muted">OFF by default — workers never pay anything. When enabled, the fee is shown in the post flow before submitting.</p>
        <UrgencyFeeForm initial={feeCfg ?? DEFAULT_URGENCY_FEE} canManage={can(user.role, "quickjobs.manage")} />
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-lg font-bold">{value}</p>
    </Card>
  );
}
