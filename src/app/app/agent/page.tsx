import { prisma, safeDb } from "@/lib/db";
import { requireDashboardUser } from "../guard";
import { AgentRegisterForm } from "@/components/app/agent-register-form";
import { Badge, Card } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function AgentConsolePage() {
  const user = await requireDashboardUser(["AGENT"]);

  // Registrations performed by this agent (from audit log)
  const registrations = await safeDb(() =>
    prisma.auditLog.findMany({
      where: { actorId: user.id, entity: "User", action: "CREATE" },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card>
        <h2 className="mb-5 font-display text-lg font-semibold">Assisted registration</h2>
        <AgentRegisterForm />
      </Card>
      <div className="space-y-4">
        <Card>
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">My registrations</p>
            <Badge tone="gold">{registrations?.length ?? 0}</Badge>
          </div>
          {!registrations || registrations.length === 0 ? (
            <p className="mt-3 text-xs text-muted">No assisted registrations yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {registrations.map((r) => (
                <li key={r.id} className="rounded-lg bg-surface-2 px-3 py-2 text-xs text-muted">
                  Worker registered • {new Date(r.createdAt).toLocaleDateString("en-GB")} • consent logged
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <p className="text-sm font-semibold">Agent rules</p>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted">
            <li>• Register only workers who are present and consenting.</li>
            <li>• Never keep or share the worker's credentials.</li>
            <li>• You cannot access accounts you registered afterward.</li>
            <li>• Every registration is audit-logged with your identity.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
