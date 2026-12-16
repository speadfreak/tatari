import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { Card } from "@/components/ui/primitives";
import { lineAdapters } from "@/lib/line/channels";
import { ChannelKillSwitches, OptOutRow } from "@/components/admin/line-admin";
import { redactAddress } from "@/lib/line/runtime";

export const dynamic = "force-dynamic";

export default async function AdminLinePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=admin");
  if (!can(user.role, "admin.settings")) redirect("/admin");

  const since24 = new Date(Date.now() - 24 * 3600_000);
  const [configs, optOuts, logs, inbound24, byChannel] = await Promise.all([
    safeDb(() => prisma.lineChannelConfig.findMany()),
    safeDb(() => prisma.lineOptOut.findMany({ orderBy: { createdAt: "desc" }, take: 50 })),
    safeDb(() =>
      prisma.lineMessageLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        select: { id: true, channel: true, direction: true, status: true, createdAt: true, body: true, redacted: true },
      }),
    ),
    safeDb(() => prisma.lineMessageLog.count({ where: { direction: "IN", createdAt: { gte: since24 } } })),
    safeDb(() => prisma.lineMessageLog.groupBy({ by: ["status"], _count: { _all: true }, where: { direction: "OUT" } })),
  ]);

  const channelNames = ["TELEGRAM", "SMS", "USSD", "WHATSAPP"] as const;
  const cfgFor = (name: string) => configs?.find((c) => c.channel === name);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Tatari Line ops</h1>
        <p className="mt-1 text-sm text-muted">
          No-smartphone access layer. Honest channel states — a channel shows &quot;sent&quot; only when a provider confirmed delivery.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Inbound (24h)" value={String(inbound24 ?? 0)} />
        {byChannel?.slice(0, 3).map((g) => (
          <Stat key={g.status} label={`Out ${g.status.toLowerCase()}`} value={String(g._count._all)} />
        ))}
      </section>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Channels & kill switches</h2>
        <p className="mt-1 text-xs text-muted">
          A channel can only be enabled after its provider is configured and verified. Turning one off stops all outbound traffic on it immediately.
        </p>
        <div className="mt-4">
          <ChannelKillSwitches
            configs={channelNames.map((name) => ({
              channel: name,
              enabled: cfgFor(name)?.enabled ?? false,
              connected: lineAdapters[name].connected(),
              status: lineAdapters[name].statusLine(),
            }))}
          />
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Recent traffic (redacted)</h2>
        <p className="mt-1 text-xs text-muted">Message bodies are privacy-sensitive; the ops view shows direction + delivery status only.</p>
        <div className="mt-3 max-h-80 overflow-y-auto">
          {(logs ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No Line traffic yet — honest empty state.</p>
          ) : (
            (logs ?? []).map((l) => (
              <div key={l.id} className="flex items-center justify-between border-b border-black/5 py-1.5 text-sm last:border-0">
                <span className="font-mono text-xs">
                  {l.channel.slice(0, 3)} {l.direction === "IN" ? "→" : "←"} {l.redacted ? "(redacted)" : l.body.slice(0, 30) + "…"}
                </span>
                <span className="text-xs text-muted">{l.status} · {new Date(l.createdAt).toLocaleString()}</span>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Opt-outs</h2>
        <p className="mt-1 text-xs text-muted">STOP is honored instantly on every channel. Clearing requires a support reason and is audit-logged.</p>
        <div className="mt-3">
          {(optOuts ?? []).length === 0 ? (
            <p className="py-4 text-sm text-muted">No opt-outs.</p>
          ) : (
            (optOuts ?? []).map((o) => (
              <OptOutRow key={o.id} id={o.id} address={redactAddress(o.address)} reason={o.reason} />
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
