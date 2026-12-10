import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { toggleFeatureFlagAction } from "@/actions/admin";
import { getFees } from "@/lib/fees";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { FeesForm } from "@/components/admin/fees-form";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const fees = await getFees();
  const flags = (await safeDb(() => prisma.featureFlag.findMany({ orderBy: { key: "asc" } }))) ?? [];
  const history = (await safeDb(() =>
    prisma.auditLog.findMany({ where: { entity: { in: ["PlatformSetting", "FeatureFlag"] } }, orderBy: { createdAt: "desc" }, take: 10 }),
  )) ?? [];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold">Settings & fees</h1>

      <Card>
        <p className="text-sm font-semibold">Platform fees (live configuration)</p>
        <p className="mt-1 text-xs text-muted">
          Current service commission: {fees.serviceCommissionPercent}% • currency {fees.currency} • employer plans:{" "}
          {fees.employerPlans.map((p) => p.name).join(", ")}. Every change is history-tracked and reflected on /pricing immediately.
        </p>
        {isDbConfigured() ? <FeesForm current={fees.serviceCommissionPercent} /> : <EmptyState title="Database not connected" body="Settings require a live database." />}
      </Card>

      <Card>
        <p className="text-sm font-semibold">Feature flags</p>
        {!isDbConfigured() || flags.length === 0 ? (
          <p className="mt-2 text-xs text-muted">No flags found — run the seed.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {flags.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-3 rounded-xl bg-surface-2 p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{f.key}</p>
                  <p className="text-xs text-muted">{f.description}</p>
                </div>
                <Badge tone={f.enabled ? "green" : "muted"} className="ms-auto">{f.enabled ? "on" : "off"}</Badge>
                <form action={toggleFeatureFlagAction}>
                  <input type="hidden" name="key" value={f.key} />
                  <input type="hidden" name="enabled" value={f.enabled ? "false" : "true"} />
                  <button className="rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:border-gold hover:text-gold">
                    {f.enabled ? "Disable" : "Enable"}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs leading-relaxed text-muted">
          The AI kill switch lives here (ai_chat flag) plus env-level FEATURE_AI_CHAT. Payments stay off until a provider is verified — flipping the flag does not fake payments.
        </p>
      </Card>

      {history.length > 0 && (
        <Card>
          <p className="text-sm font-semibold">Configuration change history</p>
          <ul className="mt-3 space-y-1.5 text-xs text-muted">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap gap-2">
                <Badge tone="muted">{h.action.toLowerCase()}</Badge>
                <span className="text-ink">{h.entity}{h.entityId ? `: ${h.entityId}` : ""}</span>
                <span className="ms-auto">{formatDate(h.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
