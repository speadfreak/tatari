import { describe, it, expect } from "vitest";
import { quoteIndicativeTotalEtb, priceDisplay, rentalDays, orderCommissionEtb, DEFAULT_HUB_REVENUE } from "../pricing";

describe("Tools Hub — pricing honesty", () => {
  it("totals are arithmetic over supplier-entered prices only", () => {
    expect(quoteIndicativeTotalEtb([{ qty: 20, unitPriceEtb: 250 }, { qty: 5, unitPriceEtb: 300 }])).toBe(6500);
  });

  it("returns null when no supplier entered any price — never a guess", () => {
    expect(quoteIndicativeTotalEtb([{ qty: 20, unitPriceEtb: null }])).toBeNull();
    expect(quoteIndicativeTotalEtb([])).toBeNull();
  });

  it("ignores null lines but totals the priced ones", () => {
    expect(quoteIndicativeTotalEtb([{ qty: 2, unitPriceEtb: 10 }, { qty: 3, unitPriceEtb: null }])).toBe(20);
  });

  it("missing price renders the confirm-with-supplier line, both languages", () => {
    expect(priceDisplay(null, null, "en")).toContain("confirm before ordering");
    expect(priceDisplay(null, null, "am")).toContain("ያረጋግጡ");
  });

  it("set prices show the last-updated date", () => {
    const d = new Date("2026-12-01");
    expect(priceDisplay(250, d, "en")).toContain("250 ETB");
    expect(priceDisplay(250, d, "en")).toContain("2026-12-01");
  });

  it("rental days are at least 1 and inclusive of partial ranges", () => {
    expect(rentalDays(new Date("2026-12-01"), new Date("2026-12-03"))).toBe(2);
    expect(rentalDays(new Date("2026-12-01T10:00:00Z"), new Date("2026-12-01T18:00:00Z"))).toBe(1);
  });

  it("commission defaults to zero and only applies when configured", () => {
    expect(orderCommissionEtb(10_000, DEFAULT_HUB_REVENUE)).toBe(0);
    expect(orderCommissionEtb(10_000, { ...DEFAULT_HUB_REVENUE, orderCommissionPct: 2.5 })).toBe(250);
  });
});
