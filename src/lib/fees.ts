import { prisma, safeDb } from "./db";

/**
 * Fee configuration lives in the PlatformSetting table (editable by the
 * Super Admin with change history) — never hard-coded in the UI.
 * Defaults below are starting configuration, displayed honestly.
 */

export type FeeConfig = {
  serviceCommissionPercent: number;
  employerPlans: { name: string; priceEtb: number; jobPosts: number; featured: boolean }[];
  currency: "ETB";
};

export const DEFAULT_FEES: FeeConfig = {
  currency: "ETB",
  serviceCommissionPercent: 5,
  employerPlans: [
    { name: "Starter", priceEtb: 0, jobPosts: 3, featured: false },
    { name: "Growth", priceEtb: 2500, jobPosts: 20, featured: true },
    { name: "Scale", priceEtb: 8000, jobPosts: -1, featured: true },
  ],
};

const FEE_KEY = "fees";

export function computeFee(amountEtb: number, percent: number) {
  const fee = Math.round(amountEtb * (percent / 100) * 100) / 100;
  return {
    amount: amountEtb,
    fee,
    net: Math.round((amountEtb - fee) * 100) / 100,
    percent,
  };
}

/** Reads the live fee configuration; falls back to documented defaults. */
export async function getFees(): Promise<FeeConfig> {
  const row = await safeDb(() => prisma.platformSetting.findUnique({ where: { key: FEE_KEY } }));
  if (!row) return DEFAULT_FEES;
  try {
    return { ...DEFAULT_FEES, ...JSON.parse(row.value) };
  } catch {
    return DEFAULT_FEES;
  }
}

/** Super Admin updates — callers must audit-log the change (before/after). */
export async function setFees(next: FeeConfig): Promise<boolean> {
  const before = await getFees();
  const res = await safeDb(() =>
    prisma.platformSetting.upsert({
      where: { key: FEE_KEY },
      create: { key: FEE_KEY, value: JSON.stringify(next) },
      update: { value: JSON.stringify(next) },
    }),
  );
  void before;
  return res !== null;
}

/* ------------------------------------------------------------------ */
/* Quick Job urgency fee — employer-side, OFF until an admin enables it. */
/* ------------------------------------------------------------------ */

export type UrgencyFeeConfig = {
  enabled: boolean;
  flatEtb: number;   // flat add-on per Quick Job
  percent: number;   // percent of the estimated job value
};

export const DEFAULT_URGENCY_FEE: UrgencyFeeConfig = {
  enabled: false, // honest default: no fee until the Super Admin turns it on
  flatEtb: 0,
  percent: 0,
};

const URGENCY_KEY = "quickJobUrgencyFee";

export async function getUrgencyFeeConfig(): Promise<UrgencyFeeConfig> {
  const row = await safeDb(() => prisma.platformSetting.findUnique({ where: { key: URGENCY_KEY } }));
  if (!row) return DEFAULT_URGENCY_FEE;
  try {
    return { ...DEFAULT_URGENCY_FEE, ...JSON.parse(row.value) };
  } catch {
    return DEFAULT_URGENCY_FEE;
  }
}

export async function setUrgencyFeeConfig(value: UrgencyFeeConfig): Promise<void> {
  await prisma.platformSetting.upsert({
    where: { key: URGENCY_KEY },
    create: { key: URGENCY_KEY, value: JSON.stringify(value) },
    update: { value: JSON.stringify(value) },
  });
}

/**
 * Estimated job value used for percentage fees: pay × slots × duration
 * (duration defaults to one day equivalent when hourly and unknown).
 */
export function estimateJobValueEtb(input: {
  payAmount: number;
  payPeriod: string;
  workersNeeded: number;
  durationHours?: number | null;
}): number {
  const perWorker =
    input.payPeriod === "HOUR"
      ? input.payAmount * (input.durationHours && input.durationHours > 0 ? input.durationHours : 8)
      : input.payAmount; // DAY | FIXED
  return Math.round(perWorker * Math.max(1, input.workersNeeded) * 100) / 100;
}

export function computeUrgencyFee(
  jobValueEtb: number,
  cfg: UrgencyFeeConfig,
): { feeEtb: number; enabled: boolean; breakdown: string } {
  if (!cfg.enabled) return { feeEtb: 0, enabled: false, breakdown: "urgencyFee.disabled" };
  const fee = Math.round((cfg.flatEtb + (jobValueEtb * cfg.percent) / 100) * 100) / 100;
  return {
    feeEtb: fee,
    enabled: true,
    breakdown: cfg.flatEtb > 0 && cfg.percent > 0
      ? `urgencyFee.both:${cfg.flatEtb}:${cfg.percent}`
      : cfg.percent > 0
        ? `urgencyFee.percent:${cfg.percent}`
        : `urgencyFee.flat:${cfg.flatEtb}`,
  };
}
