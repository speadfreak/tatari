import Link from "next/link";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { requireDashboardUser } from "../guard";
import { acceptQuotationAction, completeBookingAction } from "@/actions/services";
import { getFees, computeFee } from "@/lib/fees";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { ServiceRequestForm } from "@/components/app/service-request-form";
import { ReviewForm } from "@/components/app/review-form";
import { HonestNote } from "@/components/site/shared";
import { formatDate, formatMoney } from "@/lib/utils";
import { flags } from "@/lib/flags";

void flags;

export const dynamic = "force-dynamic";

export default async function CustomerDashboard() {
  const user = await requireDashboardUser(["CUSTOMER"]);
  const categories = (await safeDb(() => prisma.category.findMany({ where: { active: true }, orderBy: { order: "asc" } }))) ?? [];

  const requests = (await safeDb(() =>
    prisma.serviceRequest.findMany({
      where: { customerId: user.id },
      include: { category: true, quotations: { include: { worker: true } }, booking: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  )) ?? [];

  const bookings = (await safeDb(() =>
    prisma.booking.findMany({
      where: { request: { customerId: user.id } },
      include: { request: { include: { category: true } } },
      orderBy: { createdAt: "desc" },
    }),
  )) ?? [];

  const fees = await getFees();

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 font-display text-lg font-semibold">New service request</h2>
        <Card>
          {!isDbConfigured() || categories.length === 0 ? (
            <p className="text-sm text-muted">Connect the database to post requests (categories load from the DB).</p>
          ) : (
            <ServiceRequestForm categories={categories.map((c) => ({ id: c.id, name: c.nameEn }))} />
          )}
        </Card>
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-semibold">My requests & quotes</h2>
        {requests.length === 0 ? (
          <EmptyState title="No requests yet" body="Describe what you need and verified pros will send you quotations." />
        ) : (
          <ul className="space-y-3">
            {requests.map((r) => (
              <li key={r.id} className="lattice-corner rounded-2xl border border-line bg-surface/70 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{r.title}</p>
                  <Badge tone={r.status === "COMPLETED" ? "green" : r.status === "REQUESTED" ? "muted" : "gold"}>{r.status.toLowerCase()}</Badge>
                  <span className="ms-auto text-xs text-muted">{r.category.nameEn} • {formatDate(r.createdAt)}</span>
                </div>
                {r.quotations.length === 0 ? (
                  <p className="mt-2 text-xs text-muted">Waiting for quotes from verified pros…</p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {r.quotations.map((q) => {
                      const fee = computeFee(q.price, fees.serviceCommissionPercent);
                      return (
                        <li key={q.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-surface-2 p-3">
                          <div className="min-w-0">
                            <p className="text-sm font-medium">{q.worker.name}</p>
                            <p className="text-xs text-muted">
                              {formatMoney(q.price)} • platform fee {fee.fee.toLocaleString()} {fees.currency} ({fee.percent}%) • pro receives {fee.net.toLocaleString()}
                            </p>
                          </div>
                          {r.status === "QUOTED" || r.status === "REQUESTED" ? (
                            <form action={acceptQuotationAction} className="ms-auto">
                              <input type="hidden" name="quotationId" value={q.id} />
                              <button className="rounded-full bg-gold px-4 py-2 text-xs font-medium text-[#171105]">Accept quote</button>
                            </form>
                          ) : (
                            <Badge tone={q.status === "ACCEPTED" ? "green" : "muted"} className="ms-auto">{q.status.toLowerCase()}</Badge>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-lg font-semibold">My bookings</h2>
        {bookings.length === 0 ? (
          <EmptyState title="No bookings yet" body="Accept a quote to create your first booking — you'll confirm completion before any review." />
        ) : (
          <ul className="space-y-3">
            {bookings.map((b) => (
              <li key={b.id} className="rounded-2xl border border-line bg-surface/70 p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{b.request.title}</p>
                  <Badge tone={b.status === "COMPLETED" ? "green" : b.status === "DISPUTED" ? "red" : "gold"}>{b.status.toLowerCase()}</Badge>
                  <span className="ms-auto text-xs text-muted">{b.request.category.nameEn} • {formatDate(b.scheduledFor ?? b.createdAt)}</span>
                </div>
                <p className="mt-2 text-xs text-muted">you confirmed: {b.customerConfirmed ? "yes" : "no"} • worker confirmed: {b.workerConfirmed ? "yes" : "no"}</p>
                {b.status !== "COMPLETED" ? (
                  <form action={completeBookingAction} className="mt-3">
                    <input type="hidden" name="bookingId" value={b.id} />
                    <input type="hidden" name="side" value="customer" />
                    <button className="rounded-full border border-gold px-4 py-2 text-xs font-medium text-gold hover:bg-gold-soft">
                      Confirm completion
                    </button>
                  </form>
                ) : (
                  <ReviewForm targetId={b.workerId} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <HonestNote>
        Online payment is not connected yet. Fees shown are the live configuration ({fees.serviceCommissionPercent}% commission) — both sides record and confirm payments manually until a provider (Telebirr/Chapa) is verified.
      </HonestNote>
      <p className="text-center text-xs text-muted">
        Need a pro instead? <Link href="/browse/professionals" className="text-gold hover:underline">Browse professionals →</Link>
      </p>
    </div>
  );
}
