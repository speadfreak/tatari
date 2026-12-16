import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Card, EmptyState } from "@/components/ui/primitives";
import { CatalogItemForm, SubmitQuoteForm, OrderActions, RecordPaymentForm, SupplierRegisterForm, RentalHandoverActions } from "@/components/app/tools-hub";
import { activePaymentProvider } from "@/lib/tools-hub/payment-provider";

export const dynamic = "force-dynamic";

export default async function SupplierDashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/app/supplier");
  const d = getDictionary(await getLocale());

  const owned = await safeDb(() =>
    prisma.supplier.findFirst({
      where: { OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }] },
      select: {
        id: true,
        name: true,
        status: true,
        verifiedBadge: true,
        catalog: { orderBy: { updatedAt: "desc" }, take: 30 },
      },
    }),
  );

  if (!owned) {
    return (
      <div className="px-4 pb-24 pt-24 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-6">
          <h1 className="font-display text-3xl font-bold">{d.tools.supplierOnboardingTitle}</h1>
          <SupplierRegisterForm />
        </div>
      </div>
    );
  }

  const [quoteRequests, orders, rentals] = await Promise.all([
    safeDb(() =>
      prisma.supplierQuote.findMany({
        where: { supplierId: owned.id },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          status: true,
          submittedAt: true,
          request: {
            select: {
              id: true,
              title: true,
              deliverySubCity: true,
              neededBy: true,
              items: true,
              requester: { select: { name: true } },
            },
          },
          lines: { select: { id: true } },
        },
      }),
    ),
    safeDb(() =>
      prisma.supplierOrder.findMany({
        where: { supplierId: owned.id },
        orderBy: { updatedAt: "desc" },
        take: 20,
        select: {
          id: true,
          status: true,
          placedAt: true,
          buyer: { select: { name: true } },
          quote: { select: { lines: { select: { name: true, qty: true, unit: true, unitPriceEtb: true } } } },
          deliveries: { select: { status: true, etaDate: true } },
          payments: { select: { id: true, amountEtb: true, status: true } },
        },
      }),
    ),
    safeDb(() =>
      prisma.rentalBooking.findMany({
        where: { supplierId: owned.id },
        orderBy: { updatedAt: "desc" },
        take: 20,
        select: {
          id: true,
          status: true,
          startAt: true,
          endAt: true,
          qty: true,
          renter: { select: { name: true } },
          item: { select: { name: true } },
        },
      }),
    ),
  ]);

  const payment = activePaymentProvider();

  return (
    <div className="px-4 pb-24 pt-24 sm:px-6">
      <header className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-bold">{owned.name}</h1>
          <span className="rounded-full bg-black/5 px-2 py-1 text-[11px] font-bold uppercase text-muted">{owned.status}</span>
          {owned.verifiedBadge !== "NONE" ? (
            <span className="rounded-full bg-green-soft px-2 py-1 text-[11px] font-bold uppercase text-green">{owned.verifiedBadge}</span>
          ) : null}
        </div>
        <p className="mt-2 rounded-xl bg-gold-soft px-3 py-2 text-xs">{payment.statusLine("en")}</p>
      </header>

      <section className="mx-auto mt-8 grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={d.tools.pendingQuotes} value={String((quoteRequests ?? []).filter((q) => q.status === "SENT_BY_BUYER").length)} />
        <Stat label={d.tools.activeOrders} value={String((orders ?? []).filter((o) => !["RECEIPT_CONFIRMED", "CANCELLED"].includes(o.status)).length)} />
        <Stat label={d.tools.rentalsActive} value={String((rentals ?? []).filter((r) => ["REQUESTED", "CONFIRMED", "PICKED_UP"].includes(r.status)).length)} />
        <Stat label={d.tools.catalogCount} value={String(owned.catalog.length)} />
      </section>

      <section className="mx-auto mt-10 max-w-6xl space-y-8">
        <Card className="p-5">
          <h2 className="font-display text-lg font-bold">{d.tools.catalogTitle}</h2>
          <p className="mt-1 text-xs text-muted">{d.tools.catalogSupplierNote}</p>
          <div className="mt-4">
            {owned.catalog.length === 0 ? (
              <p className="text-sm text-muted">{d.tools.noItemsSupplier}</p>
            ) : (
              <div className="grid gap-2">
                {owned.catalog.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 py-2 text-sm last:border-0">
                    <span className="font-medium">{c.name}</span>
                    <span className="text-xs text-muted">
                      {c.kind} · per {c.unit} ·{" "}
                      {c.priceEtb != null ? `${c.priceEtb} ETB (${d.tools.updated} ${c.priceUpdatedAt ? new Date(c.priceUpdatedAt).toISOString().slice(0, 10) : "—"})` : d.tools.noPriceSet}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="mt-5 border-t border-black/10 pt-5">
            <h3 className="text-sm font-bold uppercase tracking-wide text-muted">{d.tools.addItem}</h3>
            <CatalogItemForm supplierId={owned.id} />
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-lg font-bold">{d.tools.quoteRequestsTitle}</h2>
          {(quoteRequests ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-muted">{d.tools.noQuoteRequests}</p>
          ) : (
            <div className="mt-3 grid gap-4">
              {(quoteRequests ?? []).map((q) => (
                <div key={q.id} className="rounded-2xl border border-black/10 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{q.request.title}</p>
                    <span className="rounded-full bg-black/5 px-2 py-1 text-[11px] font-bold uppercase text-muted">{q.status}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {q.request.requester.name} · {d.tools.deliveryTo} {q.request.deliverySubCity}
                    {q.request.neededBy ? ` · ${new Date(q.request.neededBy).toISOString().slice(0, 10)}` : ""}
                  </p>
                  <ul className="mt-2 text-sm">
                    {q.request.items.map((it, i) => (
                      <li key={i} className="border-b border-black/5 py-0.5 text-xs last:border-0">
                        {it.name} — {it.qty} {it.unit}
                      </li>
                    ))}
                  </ul>
                  {q.status === "SENT_BY_BUYER" ? <SubmitQuoteForm quoteId={q.id} items={q.request.items.map((it) => ({ name: it.name, qty: it.qty, unit: it.unit }))} /> : null}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-lg font-bold">{d.tools.ordersTitle}</h2>
          {(orders ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-muted">{d.tools.noOrders}</p>
          ) : (
            <div className="mt-3 grid gap-4">
              {(orders ?? []).map((o) => (
                <div key={o.id} className="rounded-2xl border border-black/10 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">
                      {o.buyer.name} · {new Date(o.placedAt).toISOString().slice(0, 10)}
                    </p>
                    <span className="rounded-full bg-black/5 px-2 py-1 text-[11px] font-bold uppercase text-muted">{o.status}</span>
                  </div>
                  <OrderActions orderId={o.id} status={o.status} side="supplier" />
                  <RecordPaymentForm orderId={o.id} role="supplier" records={o.payments.map((p) => ({ id: p.id, amountEtb: p.amountEtb, status: p.status }))} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-lg font-bold">{d.tools.rentalsTitle}</h2>
          {(rentals ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-muted">{d.tools.noRentals}</p>
          ) : (
            <div className="mt-3 grid gap-2">
              {(rentals ?? []).map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-black/5 py-2 text-sm last:border-0">
                  <span>
                    {r.item.name} × {r.qty} — {r.renter.name}
                  </span>
                  <span className="text-xs text-muted">
                    {new Date(r.startAt).toISOString().slice(0, 10)} → {new Date(r.endAt).toISOString().slice(0, 10)} · <span className="font-bold uppercase">{r.status}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 text-[11px] leading-relaxed text-muted">{d.tools.rentalNote}</p>
        </Card>
      </section>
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
