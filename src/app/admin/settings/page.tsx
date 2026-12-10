import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { toggleFeatureFlagAction, setExperienceSettingsAction } from "@/actions/admin";
import { getFees } from "@/lib/fees";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { FeesForm } from "@/components/admin/fees-form";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const fees = await getFees();
  const flags = (await safeDb(() => prisma.featureFlag.findMany({ orderBy: { key: "asc" } }))) ?? [];
  const settingRows = (await safeDb(() =>
    prisma.platformSetting.findMany({ where: { key: { in: ["hero_mode", "hero_media", "motion_quality"] } } }),
  )) ?? [];
  const settings = new Map(settingRows.map((s) => [s.key, s.value]));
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

      {/* ---------- Experience settings ---------- */}
      <Card>
        <p className="text-sm font-semibold">Experience (cinematic homepage)</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Controls the preloader, hero mode and motion quality. Toggles live in the feature flags above
          (preloader_enabled, cinematic_hero, day_sequence, category_marquee, cursor_glow). photo/video hero modes
          require licensed media with credit + license recorded — without them the code-generated scene is shown and
          nothing fake is promised. License details must also be recorded in /docs/MEDIA_CREDITS.md.
        </p>
        {!isDbConfigured() ? (
          <EmptyState title="Database not connected" body="Experience settings require a live database." />
        ) : (
          <form action={setExperienceSettingsAction} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium">Hero mode</span>
              <select name="hero_mode" defaultValue={settings.get("hero_mode") ?? "scene"} className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm">
                <option value="scene">scene — code-generated cinematic scene (default)</option>
                <option value="photo">photo — licensed photo with Ken Burns zoom</option>
                <option value="video">video — licensed 8–12s seamless loop</option>
              </select>
            </label>
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium">Motion quality</span>
              <select name="motion_quality" defaultValue={settings.get("motion_quality") ?? "auto"} className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm">
                <option value="auto">auto — detected per device</option>
                <option value="high">high — full layers, canvas atmosphere, cursor glow</option>
                <option value="medium">medium — reduced particles</option>
                <option value="low">low — static gradient + one SVG layer</option>
              </select>
            </label>
            <label className="block text-sm sm:col-span-2">
              <span className="mb-1.5 block font-medium">Hero media URL (only for photo/video modes)</span>
              <input name="hero_media_url" type="url" placeholder="https://…" className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm" />
            </label>
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium">Poster image URL (video mode)</span>
              <input name="hero_media_poster" type="url" placeholder="https://…" className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm" />
            </label>
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium">Credit (required for any media)</span>
              <input name="hero_media_credit" placeholder="Photographer / videographer" className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm" />
            </label>
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium">License (required for any media)</span>
              <input name="hero_media_license" placeholder="e.g. Pexels License / CC0 / own footage" className="h-11 w-full rounded-xl border border-line bg-surface px-4 text-sm" />
            </label>
            <div className="flex items-end sm:col-span-2">
              <button className="h-11 rounded-full bg-gold px-6 text-sm font-medium text-[#171105] hover:bg-gold-deep">
                Save experience settings
              </button>
              {settings.get("hero_media") && (
                <Badge tone="green" className="ms-3">media configured</Badge>
              )}
            </div>
          </form>
        )}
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
