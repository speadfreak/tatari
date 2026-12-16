/**
 * Tools & Materials Hub — pricing honesty rules.
 *
 * THIS IS NOT A CHECKOUT. Tatari never invents prices, never charges
 * workers, and never moves money. Prices exist ONLY as entered by
 * suppliers. Totals are arithmetic over supplier-entered line prices and
 * are displayed as "indicative — confirm with the supplier".
 */

export type QuoteLineInput = { qty: number; unitPriceEtb: number | null };

export function quoteIndicativeTotalEtb(lines: QuoteLineInput[]): number | null {
  let total = 0;
  let any = false;
  for (const l of lines) {
    if (l.unitPriceEtb === null || l.unitPriceEtb === undefined) continue;
    any = true;
    total += l.qty * l.unitPriceEtb;
  }
  return any ? Math.round(total * 100) / 100 : null;
}

export function priceDisplay(priceEtb: number | null, priceUpdatedAt: Date | null, lang: "en" | "am"): string {
  if (priceEtb === null || priceEtb === undefined) {
    return lang === "am" ? "ዋጋውን ከአቅራቢው ያረጋግጡ" : "Price set by supplier — confirm before ordering";
  }
  const updated = priceUpdatedAt ? new Date(priceUpdatedAt).toISOString().slice(0, 10) : null;
  return `${priceEtb} ETB${updated ? ` (${lang === "am" ? "የተዘመነ" : "updated"} ${updated})` : ""}`;
}

/** Rental days calculation for date-range bookings (inclusive). */
export function rentalDays(startAt: Date, endAt: Date): number {
  const ms = new Date(endAt).getTime() - new Date(startAt).getTime();
  return Math.max(1, Math.ceil(ms / 86_400_000));
}

/**
 * Revenue modules are config-driven, flagged and transparent. Nothing is
 * charged automatically; suppliers see every fee BEFORE committing.
 */
export type HubRevenueConfig = {
  /** Lead/quote fee: supplier pays to receive a quote request. Default OFF. */
  quoteRequestFeeEtb: number;
  /** Commission on confirmed orders (percent). Default 0 until config says otherwise. */
  orderCommissionPct: number;
  /** Promoted listing fee per active slot (ETB/week). Always labeled "Promoted". */
  promotedWeekFeeEtb: number;
};

export const DEFAULT_HUB_REVENUE: HubRevenueConfig = {
  quoteRequestFeeEtb: 0,
  orderCommissionPct: 0,
  promotedWeekFeeEtb: 0,
};

export function hubRevenueConfigKey(): string {
  return "toolsHubRevenueConfig";
}

export function orderCommissionEtb(totalEtb: number, cfg: HubRevenueConfig): number {
  if (cfg.orderCommissionPct <= 0) return 0;
  return Math.round(totalEtb * (cfg.orderCommissionPct / 100) * 100) / 100;
}

export const HUB_FEE_DISCLOSURE_EN =
  "Tatari charges suppliers a commission only on orders you confirm — the rate is shown here before you accept. Workers never pay anything.";
export const HUB_FEE_DISCLOSURE_AM =
  "ታታሪ በሚያረጋግጧቸው ትዕዛዞች ላይ ከአቅራቢዎች ማስረጃ ይወስዳል — መጠኑ ከመቀበልዎ በፊት ይታያል። ሰራተኞች ምንም አይከፍሉም።";
