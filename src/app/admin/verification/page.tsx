import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { decideVerificationAction } from "@/actions/admin";
import { Avatar, Badge, Card, EmptyState } from "@/components/ui/primitives";
import { VerificationDecisionForm } from "@/components/admin/verification-decision-form";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminVerificationPage() {
  const me = await getSessionUser();
  const queue = (await safeDb(() =>
    prisma.verificationRequest.findMany({
      where: { status: "PENDING" },
      include: { user: true },
      orderBy: { createdAt: "asc" },
    }),
  )) ?? [];
  const recent = (await safeDb(() =>
    prisma.verificationRequest.findMany({
      where: { status: { not: "PENDING" } },
      include: { user: true, reviewer: true },
      orderBy: { reviewedAt: "desc" },
      take: 8,
    }),
  )) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold">Verification queue</h1>
        <Badge tone="gold">{queue.length} pending</Badge>
        <span className="text-xs text-muted">Approving raises the user's badge level and is audit-logged. Self-approval is blocked server-side.</span>
      </div>

      {!isDbConfigured() ? (
        <EmptyState title="Database not connected" body="Connect DATABASE_URL to run the verification desk." />
      ) : queue.length === 0 ? (
        <EmptyState title="Nothing pending — the queue is clear." body="New identity, skill, employer and agent verification requests appear here with SLA timers." />
      ) : (
        <ul className="space-y-3">
          {queue.map((r) => (
            <li key={r.id} className="lattice-corner rounded-2xl border border-line bg-surface/70 p-5">
              <div className="flex flex-wrap items-center gap-3">
                <Avatar name={r.user.name} />
                <div>
                  <p className="text-sm font-semibold">{r.user.name}</p>
                  <p className="text-xs text-muted">{r.user.username ?? r.user.email ?? r.user.phone ?? "—"} • requested {formatDate(r.createdAt)}</p>
                </div>
                <Badge tone="gold" className="ms-auto">{r.type.toLowerCase()}</Badge>
              </div>
              {r.notes && <p className="mt-2 rounded-lg bg-surface-2 p-3 text-xs text-muted">“{r.notes}”</p>}
              <p className="mt-2 text-[11px] text-muted/80">
                Document viewer ships with the storage milestone — documents are stored in private buckets, never public.
              </p>
              {r.userId !== me?.id ? (
                <VerificationDecisionForm requestId={r.id} />
              ) : (
                <p className="mt-3 text-xs text-red">You cannot review your own request.</p>
              )}
            </li>
          ))}
        </ul>
      )}

      {recent.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">Recent decisions</h2>
          <Card>
            <ul className="space-y-2 text-sm">
              {recent.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-2 text-muted">
                  <Badge tone={r.status === "APPROVED" ? "green" : "red"}>{r.status.toLowerCase()}</Badge>
                  <span className="text-ink">{r.user.name}</span>
                  <span>• {r.type.toLowerCase()}</span>
                  {r.reviewer && <span>• by {r.reviewer.name}</span>}
                  {r.reviewedAt && <span className="ms-auto text-xs">{formatDate(r.reviewedAt)}</span>}
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </div>
  );
}
