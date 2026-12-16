import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Card, EmptyState } from "@/components/ui/primitives";
import { MaterialRequestForm, SendToSuppliersForm, QuoteCompare, OrderActions, RecordPaymentForm, RentalHandoverActions } from "@/components/app/tools-hub";
import { quoteIndicativeTotalEtb } from "@/lib/tools-hub/pricing";
import { activePaymentProvider } from "@/lib/tools-hub/payment-provider";

export const dynamic = "force-dynamic";

export default async function AppToolsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/app/tools");
  const d = getDictionary(await getLocale());

  const [projects, requests, suppliers] = await Promise.all([
    safeDb(() =>
      prisma.project.findMany({
        where: { ownerId: user.id },
        select: { id: true, name: true },
        orderBy: { updatedAt: "desc" },
        take: 20,
      }),
    ),
    safeDb(() =>
      prisma.materialRequest.findMany({
        where: { requesterId: user.id },
        orderBy: { updatedAt: "desc" },
        take: 20,
        select: {
          id: true,
          title: true,
          status: true,
          deliverySubCity: true,
          neededBy: true,
          createdAt: true,
          items: true,
          quotes: {
            select: {
              id: true,
              status: true,
              validUntil: true,
              supplierNote: true,
              supplier: { select: { name: true } },
              lines: { select: { name: true, qty: true, unit: true, unitPriceEtb: true } },
            },
          },
          orders: {
            select: {
              id: true,
              status: true,
              placedAt: true,
              supplier: { select: { name: true } },
              deliveries: { select: { status: true, etaDate: true } },
              payments: { select: { id: true, amountEtb: true, status: true } },
            },
          },
        },
      }),
    ),
    safeDb(() =>
      prisma.supplier.findMany({
        where: { status: "ACTIVE" },
        select: { id: true, name: true, subCities: true },
        orderBy: { name: "asc" },
        take: 60,
      }),
    ),
  ]);

  const rentals = await safeDb(() =>
    prisma.rentalBooking.findMany({
      where: { renterId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 15,
      select: {
        id: true,
        status: true,
        startAt: true,
        endAt: true,
        qty: true,
        item: { select: { name: true } },
        supplier: { select: { name: true } },
        depositNote: true,
      },
    }),
  );

  const payment = activePaymentProvider();

  return (
    <div className="px-4 pb-24 pt-24 sm:px-6">
      <header className="mx-auto max-w-6xl">
        <h1 className="font-display text-3xl font-bold">{d.tools.buyerTitle}</h1>
        <p className="mt-1 text-sm text-muted">{d.tools.buyerSubtitle}</p>
        <p className="mt-2 rounded-xl bg-gold-soft px-3 py-2 text-xs">{payment.statusLine("en")}</p>
      </header>

      <section className="mx-auto mt-8 max-w-6xl space-y-8">
        <MaterialRequestForm projects={(projects ?? []).map((p) => ({ id: p.id, name: p.name }))} />

        {(requests ?? []).length === 0 ? (
          <EmptyState title={d.tools.noRequestsTitle} body={d.tools.noRequestsBody} />
        ) : (
          (requests ?? []).map((r) => (
            <Card key={r.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold">{r.title}</h2>
                <span className="rounded-full bg-black/5 px-2 py-1 text-[11px] font-bold uppercase text-muted">{r.status}</span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {d.tools.deliveryTo} {r.deliverySubCity}
                {r.neededBy ? ` · ${d.tools.neededBy} ${new Date(r.neededBy).toISOString().slice(0, 10)}` : ""}
              </p>
              <ul className="mt-2 text-sm">
                {r.items.map((it, i) => (
                  <li key={i} className="border-b border-black/5 py-0.5 last:border-0">
                    {it.name} — {it.qty} {it.unit}
                  </li>
                ))}
              </ul>

              {r.status === "DRAFT" ? <SendToSuppliersForm requestId={r.id} suppliers={(suppliers ?? [])} /> : null}

              {r.quotes.length > 0 && ["SENT", "QUOTING", "ORDERED"].includes(r.status) ? (
                <div className="mt-4">
                  <h3 className="text-sm font-bold uppercase tracking-wide text-muted">{d.tools.quotesTitle}</h3>
                  <div className="mt-2">
                    <QuoteCompare
                      quotes={r.quotes.map((q) => ({
                        id: q.id,
                        supplierName: q.supplier.name,
                        status: q.status,
                        validUntil: q.validUntil ? new Date(q.validUntil).toISOString() : null,
                        note: q.supplierNote,
                        lines: q.lines.map((l) => ({ name: l.name, qty: l.qty, unit: l.unit, unitPriceEtb: l.unitPriceEtb })),
                        indicativeTotalEtb: quoteIndicativeTotalEtb(q.lines.map((l) => ({ qty: l.qty, unitPriceEtb: l.unitPriceEtb }))),
                      }))}
                    />
                  </div>
                </div>
              ) : null}

              {r.orders.map((o) => (
                <div key={o.id} className="mt-4 rounded-2xl border border-black/10 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">
                      {d.tools.orderFrom} {o.supplier.name}
                    </p>
                    <span className="rounded-full bg-black/5 px-2 py-1 text-[11px] font-bold uppercase text-muted">{o.status}</span>
                  </div>
                  {o.deliveries[0] ? (
                    <p className="mt-1 text-xs text-muted">
                      {d.tools.deliveryStatus}: {o.deliveries[0].status}
                      {o.deliveries[0].etaDate ? ` · ETA ${new Date(o.deliveries[0].etaDate).toISOString().slice(0, 10)}` : ""}
                    </p>
                  ) : null}
                  <OrderActions orderId={o.id} status={o.status} side="buyer" />
                  <RecordPaymentForm orderId={o.id} role="buyer" records={o.payments.map((p) => ({ id: p.id, amountEtb: p.amountEtb, status: p.status }))} />
                </div>
              ))}
            </Card>
          ))
        )}

        <Card className="p-5">
          <h2 className="font-display text-lg font-bold">{d.tools.rentalsTitle}</h2>
          {(rentals ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-muted">{d.tools.noRentals}</p>
          ) : (
            <div className="mt-3 grid gap-3">
              {(rentals ?? []).map((r) => (
                <div key={r.id} className="rounded-2xl border border-black/10 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">
                      {r.item.name} × {r.qty} — {r.supplier.name}
                    </p>
                    <span className="rounded-full bg-black/5 px-2 py-1 text-[11px] font-bold uppercase text-muted">{r.status}</span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {new Date(r.startAt).toISOString().slice(0, 10)} → {new Date(r.endAt).toISOString().slice(0, 10)}
                    {r.depositNote ? ` · ${d.tools.depositNote}: ${r.depositNote}` : ""}
                  </p>
                  <RentalHandoverActions bookingId={r.id} status={r.status} side="renter" />
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
