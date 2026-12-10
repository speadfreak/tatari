import { prisma, safeDb } from "@/lib/db";
import { requireDashboardUser } from "../../guard";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import { markNotificationsReadAction } from "@/actions/profile";

export const dynamic = "force-dynamic";

export default async function WorkerNotificationsPage() {
  const user = await requireDashboardUser(["WORKER", "AGENT"]);
  const notifications = await safeDb(() =>
    prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30 }),
  );
  const unread = (notifications ?? []).filter((n) => !n.readAt).length;

  return (
    <div className="space-y-4">
      <form action={markNotificationsReadAction}>
        <button className="rounded-full border border-line px-4 py-2 text-xs text-muted hover:border-gold hover:text-gold" disabled={!unread}>
          Mark all read {unread ? `(${unread})` : ""}
        </button>
      </form>
      {!notifications || notifications.length === 0 ? (
        <EmptyState title="No notifications" body="Matching opportunities, application updates and verification results will appear here." />
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => (
            <li key={n.id} className={`rounded-xl border p-4 ${n.readAt ? "border-line bg-surface/60" : "border-gold/40 bg-gold-soft"}`}>
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium">{n.title}</p>
                {!n.readAt && <Badge tone="gold">new</Badge>}
                <span className="ms-auto text-[10px] text-muted">{formatDate(n.createdAt)}</span>
              </div>
              <p className="mt-1 text-xs text-muted">{n.body}</p>
            </li>
          ))}
        </ul>
      )}
      <Card>
        <p className="text-sm font-semibold">Quiet hours & channels</p>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Channel preferences (SMS/email) activate when the SMS/email provider is connected. Until then notifications stay in-app only — honest by default.
        </p>
      </Card>
    </div>
  );
}
