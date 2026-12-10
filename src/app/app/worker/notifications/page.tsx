import { prisma, safeDb } from "@/lib/db";
import { requireDashboardUser } from "../../guard";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import { markNotificationsReadAction } from "@/actions/profile";
import { decideContactRequest, blockContactRequester } from "@/actions/contact";
import { FeedRefresh } from "@/components/site/refresh";
import { Phone, ShieldAlert, MessageSquare } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function WorkerNotificationsPage() {
  const user = await requireDashboardUser(["WORKER", "AGENT"]);

  const [notifications, contactRequests] = await Promise.all([
    safeDb(() =>
      prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30 }),
    ),
    safeDb(() =>
      prisma.contactRequest.findMany({
        where: { workerId: user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { requester: { select: { name: true, verificationLevel: true } } },
      }),
    ),
  ]);

  const unread = (notifications ?? []).filter((n) => !n.readAt).length;
  const requests = contactRequests ?? [];
  const pendingCount = requests.filter((r) => r.status === "PENDING").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <form action={markNotificationsReadAction}>
          <button className="rounded-full border border-line px-4 py-2 text-xs text-muted hover:border-gold hover:text-gold" disabled={!unread}>
            Mark all read {unread ? `(${unread})` : ""}
          </button>
        </form>
        <FeedRefresh />
      </div>

      {/* Contact requests — decide who gets your number */}
      <Card>
        <p className="flex items-center gap-2 text-sm font-semibold">
          <Phone className="size-4 text-gold" aria-hidden="true" />
          Contact requests {pendingCount > 0 ? <Badge tone="gold">{pendingCount}</Badge> : null}
        </p>
        <p className="mt-1 text-xs text-muted">
          People who asked to reach you. Share your number only with people you choose — it is never shown publicly.
        </p>
        {requests.length === 0 ? (
          <p className="mt-3 text-xs text-muted">No contact requests yet.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {requests.map((r) => (
              <li key={r.id} className={`rounded-xl border p-4 ${r.status === "PENDING" ? "border-gold/40 bg-gold-soft" : "border-line bg-surface/60"}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">{r.requester.name}</p>
                  <Badge tone="muted">badge {r.requester.verificationLevel}</Badge>
                  <Badge tone="muted">{r.kind === "CALL" ? "Call" : "Message"}</Badge>
                  <span className="ms-auto text-[10px] text-muted">{formatDate(r.createdAt)}</span>
                </div>
                {r.message && <p className="mt-1.5 text-xs text-muted">“{r.message}”</p>}
                {r.status === "PENDING" ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <form action={decideContactRequest}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="decision" value="SHARED" />
                      <button className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gold px-4 text-xs font-bold text-[#171105] hover:bg-gold-deep">
                        <Phone className="size-3.5" aria-hidden="true" /> Share my number
                      </button>
                    </form>
                    <form action={decideContactRequest}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="decision" value="DECLINED" />
                      <button className="inline-flex min-h-[44px] items-center rounded-full border border-line px-4 text-xs text-muted hover:border-gold hover:text-gold">
                        Decline
                      </button>
                    </form>
                    <form action={blockContactRequester}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="reason" value="Blocked by worker from contact request" />
                      <button className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-red/40 px-4 text-xs text-red hover:bg-red-soft">
                        <ShieldAlert className="size-3.5" aria-hidden="true" /> Block & report
                      </button>
                    </form>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-muted">
                    {r.status === "SHARED" ? "You shared your number with this person." : "Declined."}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {!notifications || notifications.length === 0 ? (
        <EmptyState title="No notifications" body="Matching opportunities, application updates and verification results will appear here." />
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => (
            <li key={n.id} className={`rounded-xl border p-4 ${n.readAt ? "border-line bg-surface/60" : "border-gold/40 bg-gold-soft"}`}>
              <div className="flex items-center gap-2">
                {n.type === "CONTACT_REQUEST" || n.type === "CONTACT_DECISION" ? (
                  <MessageSquare className="size-4 text-gold" aria-hidden="true" />
                ) : null}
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
