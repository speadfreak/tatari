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
  const row = await safeDb(() =>
    prisma.platformSetting.findUnique({ where: { key: FEE_KEY } }),
  );
  if (!row) return DEFAULT_FEES;
  try {
    const parsed = JSON.parse(row.value) as Partial<FeeConfig>;
    return {
      ...DEFAULT_FEES,
      ...parsed,
      employerPlans: parsed.employerPlans ?? DEFAULT_FEES.employerPlans,
    };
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
