import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { Card } from "@/components/ui/primitives";
import { getHubRevenueConfig } from "@/actions/tools-hub";
import { SupplierAdminActions, HubRevenueForm } from "@/components/admin/tools-admin";

export const dynamic = "force-dynamic";

export default async function AdminToolsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=admin");
  if (!can(user.role, "admin.verify")) redirect("/admin");

  const [suppliers, promoted, cfg] = await Promise.all([
    safeDb(() =>
      prisma.supplier.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, name: true, status: true, verifiedBadge: true, city: true, owner: { select: { name: true } }, createdAt: true, _count: { select: { catalog: true, orders: true, reviews: true } } },
      }),
    ),
    safeDb(() =>
      prisma.promotionSlot.findMany({ where: { status: "ACTIVE" }, take: 20, select: { id: true, supplier: { select: { name: true } }, endsAt: true, feeEtb: true } }),
    ),
    getHubRevenueConfig(),
  ]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Tools & Materials Hub ops</h1>
        <p className="mt-1 text-sm text-muted">Supplier verification, promoted slots and transparent fee configuration.</p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Suppliers" value={String(suppliers?.length ?? 0)} />
        <Stat label="Pending verification" value={String((suppliers ?? []).filter((s) => s.status === "PENDING").length)} />
        <Stat label="Active" value={String((suppliers ?? []).filter((s) => s.status === "ACTIVE").length)} />
        <Stat label="Promoted slots" value={String(promoted?.length ?? 0)} />
      </section>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Suppliers</h2>
        <p className="mt-1 text-xs text-muted">Supplier badge levels are separate from worker verification levels.</p>
        <div className="mt-4 grid gap-4">
          {(suppliers ?? []).map((s) => (
            <div key={s.id} className="rounded-2xl border border-black/10 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-xs text-muted">
                    {s.owner.name} · {s.city} · {s._count.catalog} items · {s._count.orders} orders · {s._count.reviews} reviews
                  </p>
                </div>
                <span className="rounded-full bg-black/5 px-2 py-1 text-[11px] font-bold uppercase text-muted">{s.status}</span>
              </div>
              <SupplierAdminActions supplierId={s.id} status={s.status} verifiedBadge={s.verifiedBadge} />
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Revenue configuration (transparent)</h2>
        <p className="mt-1 text-xs text-muted">
          Every rate is shown to suppliers before they commit. Workers are never charged. Defaults are 0 — nothing is charged until configured.
        </p>
        <HubRevenueForm initial={cfg} />
        <div className="mt-4">
          {(promoted ?? []).length === 0 ? (
            <p className="text-sm text-muted">No active promoted slots.</p>
          ) : (
            (promoted ?? []).map((p) => (
              <p key={p.id} className="border-b border-black/5 py-1.5 text-sm last:border-0">
                {p.supplier.name} — {p.feeEtb} ETB, ends {new Date(p.endsAt).toISOString().slice(0, 10)} <span className="text-xs text-muted">(always labeled &quot;Promoted&quot;)</span>
              </p>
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
