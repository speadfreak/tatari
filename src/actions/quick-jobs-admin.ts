"use server";

import { revalidatePath } from "next/cache";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { getQuickJobConfig, setQuickJobConfig, type QuickJobConfig } from "@/lib/quick-jobs/config";
import { getUrgencyFeeConfig, setUrgencyFeeConfig, type UrgencyFeeConfig } from "@/lib/fees";

export type AdminConfigState = { error?: string; ok?: boolean } | null;

function num(formData: FormData, key: string, fallback: number): number {
  const v = Number(formData.get(key));
  return Number.isFinite(v) ? v : fallback;
}

export async function saveQuickJobConfigAction(_prev: AdminConfigState, formData: FormData): Promise<AdminConfigState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user || !can(user.role, "quickjobs.manage")) return { error: "FORBIDDEN" };

  const current = await getQuickJobConfig();
  const next: QuickJobConfig = {
    ...current,
    claimWindows: {
      NOW: Math.max(1, num(formData, "windowNow", current.claimWindows.NOW)),
      TODAY: Math.max(1, num(formData, "windowToday", current.claimWindows.TODAY)),
      TOMORROW: Math.max(1, num(formData, "windowTomorrow", current.claimWindows.TOMORROW)),
    },
    radiusSteps: (formData.get("radiusSteps") as string | null)
      ?.split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0)
      .slice(0, 4) ?? current.radiusSteps,
    maxAutoExtends: Math.max(0, Math.min(3, num(formData, "maxAutoExtends", current.maxAutoExtends))),
    postMinVerification: Math.max(0, Math.min(3, num(formData, "postMinVerification", current.postMinVerification))),
    highPayEtbThreshold: Math.max(0, num(formData, "highPayEtbThreshold", current.highPayEtbThreshold)),
    alertBatchSize: Math.max(1, Math.min(200, num(formData, "alertBatchSize", current.alertBatchSize))),
    maxAlertsPerWorkerPerDay: Math.max(1, Math.min(50, num(formData, "maxAlertsPerWorkerPerDay", current.maxAlertsPerWorkerPerDay))),
    fairnessBoostDays: Math.max(1, Math.min(60, num(formData, "fairnessBoostDays", current.fairnessBoostDays))),
    quietHours: {
      from: Math.max(0, Math.min(23, num(formData, "quietFrom", current.quietHours.from))),
      to: Math.max(0, Math.min(23, num(formData, "quietTo", current.quietHours.to))),
    },
    weights: {
      ...current.weights,
      distance: Math.max(0, num(formData, "wDistance", current.weights.distance)),
      skillMatch: Math.max(0, num(formData, "wSkillMatch", current.weights.skillMatch)),
      verification: Math.max(0, num(formData, "wVerification", current.weights.verification)),
      rating: Math.max(0, num(formData, "wRating", current.weights.rating)),
      reliability: Math.max(0, num(formData, "wReliability", current.weights.reliability)),
      fairness: Math.max(0, num(formData, "wFairness", current.weights.fairness)),
    },
  };

  await setQuickJobConfig(next, user.id);
  await audit({ action: "CONFIG", entity: "PlatformSetting", entityId: "quickJobsConfig", actorId: user.id, before: current as unknown as Record<string, unknown>, after: next as unknown as Record<string, unknown> });
  revalidatePath("/admin/quick-jobs");
  return { ok: true };
}

export async function setUrgencyFeeAction(_prev: AdminConfigState, formData: FormData): Promise<AdminConfigState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user || !can(user.role, "quickjobs.manage")) return { error: "FORBIDDEN" };

  const current = await getUrgencyFeeConfig();
  const next: UrgencyFeeConfig = {
    enabled: formData.get("enabled") === "on",
    flatEtb: Math.max(0, num(formData, "flatEtb", current.flatEtb)),
    percent: Math.max(0, Math.min(30, num(formData, "percent", current.percent))),
  };
  await setUrgencyFeeConfig(next);
  await audit({ action: "FEE", entity: "PlatformSetting", entityId: "quickJobUrgencyFee", actorId: user.id, before: current as unknown as Record<string, unknown>, after: next as unknown as Record<string, unknown> });
  revalidatePath("/admin/quick-jobs");
  revalidatePath("/pricing");
  return { ok: true };
}

export async function toggleQuickJobsKillSwitchAction(enabled: boolean): Promise<AdminConfigState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user || !can(user.role, "quickjobs.manage")) return { error: "FORBIDDEN" };
  const current = await getQuickJobConfig();
  const next: QuickJobConfig = { ...current, killSwitch: enabled };
  await setQuickJobConfig(next, user.id);
  await audit({ action: "CONFIG", entity: "PlatformSetting", entityId: "quickJobsKillSwitch", actorId: user.id, before: { killSwitch: current.killSwitch }, after: { killSwitch: enabled } });
  revalidatePath("/admin/quick-jobs");
  return { ok: true };
}
