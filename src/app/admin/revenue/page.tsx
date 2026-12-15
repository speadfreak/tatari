import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { Card } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/utils";
import { getFees } from "@/lib/fees";

export const dynamic = "force-dynamic";

/**
 * Revenue dashboard — REAL records only (QuickJobPayment confirmations,
 * recorded urgency fees, subscription invoices when they exist). Nothing
 * simulated; empty states are honest.
 */
export default async function AdminRevenuePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=admin");
  if (!can(user.role, "finance.view") && !can(user.role, "quickjobs.manage")) redirect("/admin");

  const fees = await getFees();

  const [confirmedAgg, pendingAgg, feeAgg, invoiceAgg] = await Promise.all([
    safeDb(() => prisma.quickJobPayment.aggregate({ where: { status: "CONFIRMED" }, _sum: { amountEtb: true }, _count: true })),
    safeDb(() => prisma.quickJobPayment.aggregate({ where: { status: "RECORDED" }, _sum: { amountEtb: true }, _count: true })),
    safeDb(() =>
      prisma.quickJob.aggregate({
        where: { status: { in: ["CONFIRMED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS", "COMPLETED", "REVIEWED"] }, feeEtb: { gt: 0 } },
        _sum: { feeEtb: true },
        _count: true,
      }),
    ),
    safeDb(() => prisma.platformSetting.findUnique({ where: { key: "subscriptionInvoices" }, select: { value: true } })),
  ]);

  const confirmed = confirmedAgg?._sum.amountEtb ?? 0;
  const pending = pendingAgg?._sum.amountEtb ?? 0;
  const urgencyFees = feeAgg?._sum.feeEtb ?? 0;
  const commission = Math.round(confirmed * (fees.serviceCommissionPercent / 100) * 100) / 100;

  // Subscription invoices: manual invoicing records (Phase 4 flag) — read-only here.
  let invoices: Array<{ org: string; plan: string; amountEtb: number; status: string; period: string }> = [];
  if (invoiceAgg) {
    try {
      invoices = JSON.parse(invoiceAgg.value) as typeof invoices;
    } catch {
      invoices = [];
    }
  }
  const invoiceMrr = invoices.filter((i) => i.status === "PAID").reduce((a, i) => a + i.amountEtb, 0);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Revenue — real records only</h1>
        <p className="mt-1 text-sm text-muted">
          Nothing simulated. Payment provider is not connected; the rows below exist only because real people recorded and confirmed real payments.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Confirmed worker earnings" value={formatMoney(confirmed)} sub={`${confirmedAgg?._count ?? 0} payments`} />
        <Stat label="Pending worker confirmation" value={formatMoney(pending)} sub={`${pendingAgg?._count ?? 0} payments`} />
        <Stat label="Urgency fees (recorded)" value={formatMoney(urgencyFees)} sub={`${feeAgg?._count ?? 0} filled jobs · config-driven`} />
        <Stat label="Service commission (accrued)" value={formatMoney(commission)} sub={`${fees.serviceCommissionPercent}% on confirmed bookings`} />
        <Stat label="Subscription invoices (paid)" value={formatMoney(invoiceMrr)} sub={`${invoices.length} invoices on record`} />
        <Stat label="Provider status" value="Not connected" sub="Telebirr / Chapa — honest state until contracts + tests pass" />
      </section>

      {invoices.length > 0 && (
        <Card className="p-5">
          <h2 className="font-display text-lg font-bold">Subscription invoices (manual)</h2>
          <div className="mt-3 space-y-2">
            {invoices.map((i, idx) => (
              <div key={idx} className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-sm">
                <span className="font-medium">{i.org} · {i.plan} · {i.period}</span>
                <span className="text-muted">{formatMoney(i.amountEtb)} · {i.status}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Take rate context</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Urgency fees are OFF by default — the Super Admin enables them with an audit-logged change and they are shown to employers before posting.
          Workers are never charged anything. Employer plans ({fees.employerPlans.map((p) => p.name).join(" / ")}) are invoiced manually until a
          billing provider is connected and tested. Every number on this page traces to a database row.
        </p>
      </Card>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-lg font-bold">{value}</p>
      <p className="mt-0.5 text-[11px] text-muted">{sub}</p>
    </Card>
  );
}
