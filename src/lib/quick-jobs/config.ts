import { prisma, safeDb } from "@/lib/db";

/**
 * Quick Jobs configuration — lives in PlatformSetting (Super Admin
 * editable with change history), never hard-coded in the UI.
 * Defaults are honest starting points, shown on /admin/quick-jobs.
 */

export type QuickJobWeights = {
  distance: number;
  skillMatch: number;
  verification: number;
  rating: number;
  reliability: number;
  payCompatibility: number;
  responseSpeed: number;
  fairness: number;
};

export type QuickJobConfig = {
  killSwitch: boolean;
  claimWindows: { NOW: number; TODAY: number; TOMORROW: number }; // minutes
  radiusSteps: number[]; // auto-widen steps when nobody claims (with consent)
  maxAutoExtends: number;
  weights: QuickJobWeights;
  fairnessBoostDays: number; // window for the "fewer opportunities recently" boost
  postMinVerification: number; // employer verification needed to post
  highPayEtbThreshold: number; // above this, extra verification recommended
  alertBatchSize: number; // workers notified per alert wave
  quietHours: { from: number; to: number }; // Addis Ababa local hours
  maxAlertsPerWorkerPerDay: number;
  autoExtendOnce: boolean;
};

export const DEFAULT_QUICK_JOB_CONFIG: QuickJobConfig = {
  killSwitch: false,
  claimWindows: { NOW: 10, TODAY: 30, TOMORROW: 120 },
  radiusSteps: [2, 5, 10],
  maxAutoExtends: 1,
  weights: {
    distance: 22,
    skillMatch: 20,
    verification: 15,
    rating: 12,
    reliability: 15,
    payCompatibility: 8,
    responseSpeed: 3,
    fairness: 5,
  },
  fairnessBoostDays: 7,
  postMinVerification: 1,
  highPayEtbThreshold: 3000,
  alertBatchSize: 30,
  quietHours: { from: 22, to: 6 },
  maxAlertsPerWorkerPerDay: 6,
  autoExtendOnce: true,
};

const KEY = "quickJobsConfig";

let cache: { value: QuickJobConfig; at: number } | null = null;
const CACHE_MS = 30_000;

function mergeConfig(raw: unknown): QuickJobConfig {
  const d = DEFAULT_QUICK_JOB_CONFIG;
  if (!raw || typeof raw !== "object") return d;
  const r = raw as Partial<QuickJobConfig>;
  return {
    ...d,
    ...r,
    claimWindows: { ...d.claimWindows, ...(r.claimWindows ?? {}) },
    quietHours: { ...d.quietHours, ...(r.quietHours ?? {}) },
    weights: { ...d.weights, ...(r.weights ?? {}) },
    radiusSteps: Array.isArray(r.radiusSteps) && r.radiusSteps.length ? r.radiusSteps : d.radiusSteps,
  };
}

/** Reads live config (30s cache); falls back to documented defaults. */
export async function getQuickJobConfig(): Promise<QuickJobConfig> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;
  const row = await safeDb(() => prisma.platformSetting.findUnique({ where: { key: KEY } }));
  const value = mergeConfig(row ? safeJson(row.value) : null);
  cache = { value, at: Date.now() };
  return value;
}

/** Super Admin write — invalidates cache, leaves an audit trail to the caller. */
export async function setQuickJobConfig(value: QuickJobConfig, updatedById?: string): Promise<void> {
  await prisma.platformSetting.upsert({
    where: { key: KEY },
    create: { key: KEY, value: JSON.stringify(value), updatedById },
    update: { value: JSON.stringify(value), updatedById },
  });
  cache = { value, at: Date.now() };
}

export function invalidateQuickJobConfigCache() {
  cache = null;
}

function safeJson(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

/** Claim window for a start option (minutes). */
export function claimWindowFor(startOption: string, cfg: QuickJobConfig): number {
  if (startOption === "NOW") return cfg.claimWindows.NOW;
  if (startOption === "TOMORROW") return cfg.claimWindows.TOMORROW;
  return cfg.claimWindows.TODAY;
}
