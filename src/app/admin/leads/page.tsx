import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { handleLeadAction } from "@/actions/admin";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage() {
  const leads = (await safeDb(() => prisma.leadInquiry.findMany({ orderBy: { createdAt: "desc" }, take: 50 }))) ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold">Support inbox</h1>
        <Badge tone="gold">{leads.filter((l) => l.status === "NEW").length} new</Badge>
      </div>

      {!isDbConfigured() ? (
        <EmptyState title="Database not connected" body="Connect DATABASE_URL to receive leads." />
      ) : leads.length === 0 ? (
        <EmptyState title="Inbox zero" body="Contact forms, partner/investor leads, demo requests and waitlist signups land here — each saved as a real record." />
      ) : (
        <ul className="space-y-3">
          {leads.map((l) => (
            <li key={l.id} className="lattice-corner rounded-2xl border border-line bg-surface/70 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{l.name}</p>
                <Badge tone="gold">{l.type.toLowerCase()}</Badge>
                <Badge tone={l.status === "NEW" ? "green" : "muted"}>{l.status.toLowerCase()}</Badge>
                <span className="ms-auto text-xs text-muted">{formatDate(l.createdAt)}</span>
              </div>
              <p className="mt-2 text-xs text-muted">
                {l.email}{l.phone ? ` • ${l.phone}` : ""}{l.organization ? ` • ${l.organization}` : ""}
              </p>
              <p className="mt-2 rounded-lg bg-surface-2 p-3 text-sm leading-relaxed text-muted">{l.message}</p>
              {l.status === "NEW" && (
                <form action={handleLeadAction} className="mt-3">
                  <input type="hidden" name="leadId" value={l.id} />
                  <input type="hidden" name="status" value="HANDLED" />
                  <button className="rounded-full border border-line px-4 py-2 text-xs text-muted hover:border-gold hover:text-gold">
                    Mark handled
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
