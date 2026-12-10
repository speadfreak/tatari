import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const logs = (await safeDb(() =>
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 60, include: { actor: true } }),
  )) ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold">Audit log</h1>
        <span className="text-xs text-muted">Immutable. Who did what, when — before/after values where applicable.</span>
      </div>

      {!isDbConfigured() || logs.length === 0 ? (
        <EmptyState title="No audit entries yet" body="Logins, verification decisions, moderation actions, config changes and AI usage appear here." />
      ) : (
        <Card>
          <ul className="divide-y divide-[var(--line)] text-sm">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-2 py-2.5">
                <Badge tone={l.action === "LOGIN_FAILED" ? "red" : "muted"}>{l.action.toLowerCase()}</Badge>
                <span className="text-ink">{l.entity}{l.entityId ? `:${l.entityId.slice(0, 10)}` : ""}</span>
                {l.actor && <span className="text-xs text-muted">by {l.actor.name}</span>}
                {l.ip && <span className="text-[10px] text-muted/70">{l.ip}</span>}
                <span className="ms-auto text-xs text-muted">{formatDate(l.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
