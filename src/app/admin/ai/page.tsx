import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { Card, Badge } from "@/components/ui/primitives";
import { aiStatus, AI_VERSION, featureEnabled } from "@/lib/ai";
import { AiFeatureFlags } from "@/components/admin/ai-console";

export const dynamic = "force-dynamic";

export default async function AdminAiPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=admin");
  if (!can(user.role, "ai.manage")) redirect("/admin");

  const status = aiStatus();
  const features = await Promise.all(
    (["assistant", "quickPostAssist", "translateAssist", "profileCoach", "adminInsight"] as const).map(async (f) => ({
      feature: f,
      enabled: await featureEnabled(f),
    })),
  );

  const since24 = new Date(Date.now() - 86400_000);
  const usage = await safeDb(() =>
    prisma.aiUsage.groupBy({
      by: ["feature", "provider"],
      where: { createdAt: { gte: since24 } },
      _count: true,
      _sum: { costUsd: true, latencyMs: true },
      _avg: { latencyMs: true },
    }),
  );
  const errors = await safeDb(() =>
    prisma.aiUsage.findMany({ where: { ok: false, createdAt: { gte: since24 } }, orderBy: { createdAt: "desc" }, take: 8, select: { feature: true, error: true, createdAt: true } }),
  );
  const budgetRow = await safeDb(() => prisma.platformSetting.findUnique({ where: { key: "aiDailyBudgetUsd" }, select: { value: true } }));
  const spent = await safeDb(() =>
    prisma.aiUsage.aggregate({ where: { createdAt: { gte: since24 } }, _sum: { costUsd: true } }),
  );

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-2xl font-bold">AI console</h1>
        <p className="mt-1 text-sm text-muted">Honest governance: usage, cost, latency, per-feature switches, prompt version. Keys stay server-side.</p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs text-muted">Provider</p>
          <p className="mt-1 font-bold">{status.connected ? status.provider : "rule-based (honest fallback)"}</p>
          <p className="mt-0.5 text-[11px] text-muted">{status.connected ? status.model : "Set AI_PROVIDER + AI_API_KEY to connect"}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Prompt version</p>
          <p className="mt-1 font-bold">{AI_VERSION}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Cost today (est.)</p>
          <p className="mt-1 font-bold">${((spent?._sum.costUsd ?? 0) as number).toFixed(4)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-muted">Daily budget cap</p>
          <p className="mt-1 font-bold">{budgetRow ? `$${budgetRow.value}` : "not set"}</p>
        </Card>
      </section>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Feature switches</h2>
        <p className="mt-1 text-xs text-muted">With no provider connected, features run documented rule-based paths (labeled honestly in the UI).</p>
        <AiFeatureFlags features={features} canManage={can(user.role, "ai.manage")} />
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Usage (24h)</h2>
        <div className="mt-3 space-y-2">
          {(usage ?? []).length === 0 && <p className="text-sm text-muted">No calls in the last 24h.</p>}
          {(usage ?? []).map((u) => (
            <div key={`${u.feature}-${u.provider}`} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2">
              <div>
                <p className="text-sm font-medium">{u.feature}</p>
                <p className="text-[11px] text-muted">{u.provider}</p>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted">
                <span>{u._count} calls</span>
                <span>~{Math.round(u._avg.latencyMs ?? 0)}ms avg</span>
                <span>${(u._sum.costUsd ?? 0).toFixed(4)}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Recent errors (24h)</h2>
        <div className="mt-3 space-y-2">
          {(errors ?? []).length === 0 && <p className="text-sm text-muted">None.</p>}
          {(errors ?? []).map((e, i) => (
            <div key={i} className="flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2">
                <Badge tone="muted">{e.feature}</Badge>
                <span className="text-muted">{e.error ?? "unknown"}</span>
              </div>
              <span className="text-[11px] text-muted">{new Date(e.createdAt).toLocaleTimeString()}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
