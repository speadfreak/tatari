import { prisma, safeDb } from "@/lib/db";
import { requireDashboardUser } from "../../guard";
import { Card, Badge, EmptyState } from "@/components/ui/primitives";
import { formatDate, formatMoney } from "@/lib/utils";
import { HonestNote } from "@/components/site/shared";

export const dynamic = "force-dynamic";

export default async function WorkerBookingsPage() {
  const user = await requireDashboardUser(["WORKER", "AGENT"]);

  const bookings = await safeDb(() =>
    prisma.booking.findMany({
      where: { workerId: user.id },
      include: { request: { include: { category: true } } },
      orderBy: { createdAt: "desc" },
    }),
  );

  return (
    <div className="space-y-6">
      {!bookings || bookings.length === 0 ? (
        <EmptyState
          icon={undefined}
          title="No bookings yet"
          body="When a customer accepts your quotation, the booking appears here with status tracking and completion confirmation."
        />
      ) : (
        <ul className="space-y-3">
          {bookings.map((b) => (
            <li key={b.id} className="rounded-2xl border border-line bg-surface/70 p-5">
              <div className="flex flex-wrap items-center gap-3">
                <div className="min-w-0">
                  <p className="font-medium">{b.request.title}</p>
                  <p className="text-xs text-muted">
                    {b.request.category.nameEn} • {b.request.subCity ?? "Addis Ababa"} • {formatDate(b.scheduledFor ?? b.createdAt)}
                  </p>
                </div>
                <Badge tone={b.status === "COMPLETED" ? "green" : b.status === "DISPUTED" ? "red" : "gold"} className="ms-auto">
                  {b.status.toLowerCase()}
                </Badge>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted">
                <span>worker confirmed: {b.workerConfirmed ? "yes" : "no"}</span>
                <span>• customer confirmed: {b.customerConfirmed ? "yes" : "no"}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <HonestNote>
        Payment recording is manual until a provider is connected: the agreed price is logged when both sides confirm completion — nothing pretends to be paid.
      </HonestNote>
      <Card>
        <p className="text-sm font-semibold">Earnings record</p>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Confirmed completed bookings build your personal work record — a proof-of-income history you own.
        </p>
      </Card>
    </div>
  );
}
