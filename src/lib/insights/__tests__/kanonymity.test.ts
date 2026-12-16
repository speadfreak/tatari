import { describe, it, expect } from "vitest";
import { aggregateInsights, filterConsentedRows, scopeHash, DEFAULT_K, type WorkerRow } from "../kanonymity";

function row(id: string, subCity: string | null, tradeSlug: string, pay: number | null = 500, xp = 3, jobs = 4): WorkerRow {
  return { userId: id, subCity, tradeSlug, expectedDailyPay: pay, experienceYears: xp, quickJobsCompleted: jobs };
}

describe("Labor Insights — k-anonymity", () => {
  it("suppresses cells below k entirely", () => {
    const rows = [
      row("a", "Bole", "masonry"),
      row("b", "Bole", "masonry"),
      row("c", "Bole", "masonry"),
      row("d", "Bole", "masonry"),
    ];
    const res = aggregateInsights(rows, 5);
    expect(res.cells).toHaveLength(0);
    expect(res.suppressedCells).toBe(1);
    expect(res.k).toBe(5);
  });

  it("publishes cells at exactly k contributors with medians", () => {
    const rows = [1, 2, 3, 4, 6].map((p, i) => row(`w${i}`, "Bole", "masonry", p * 100));
    const res = aggregateInsights(rows, 5);
    expect(res.cells).toHaveLength(1);
    expect(res.cells[0].workers).toBe(5);
    expect(res.cells[0].medianDailyPayEtb).toBe(300); // median of 100..600
    expect(res.suppressedCells).toBe(0);
  });

  it("drops metric values computed from fewer than k values", () => {
    // 5 workers, but only 3 reported a pay → median pay suppressed to null
    const rows = [row("a", "Yeka", "helpers", 400), row("b", "Yeka", "helpers", 500), row("c", "Yeka", "helpers", 600), row("d", "Yeka", "helpers", null), row("e", "Yeka", "helpers", null)];
    const res = aggregateInsights(rows, 5);
    expect(res.cells).toHaveLength(1);
    expect(res.cells[0].medianDailyPayEtb).toBeNull();
    expect(res.cells[0].workers).toBe(5);
  });

  it("splits cells by sub-city and trade", () => {
    const rows = [...Array(5).keys()].map((i) => row(`a${i}`, "Bole", "masonry")).concat([row("b1", "Bole", "helpers"), row("b2", "Bole", "helpers")]);
    const res = aggregateInsights(rows, 5);
    expect(res.cells).toHaveLength(1); // only the masonry cell survives
    expect(res.suppressedCells).toBe(1);
  });

  it("never counts rows without usable approximate attributes", () => {
    const rows = [...Array(6).keys()].map((i) => row(`a${i}`, null, "masonry"));
    const res = aggregateInsights(rows, 5);
    expect(res.cells).toHaveLength(0);
    expect(res.suppressedCells).toBe(0); // they never entered a cell
    expect(res.contributingWorkers).toBe(0);
  });

  it("filters out non-consented rows (defense in depth)", () => {
    const rows = [row("a", "Bole", "masonry"), row("b", "Bole", "masonry")];
    const kept = filterConsentedRows(rows, new Set(["a"]));
    expect(kept).toHaveLength(1);
    expect(kept[0].userId).toBe("a");
  });

  it("scope hash is deterministic and ALL is the empty scope", () => {
    expect(scopeHash({})).toBe("ALL");
    expect(scopeHash({ subCity: "Bole" })).toBe("subCity=Bole");
    expect(scopeHash({ subCity: "Bole", tradeSlug: "masonry" })).toBe("subCity=Bole|trade=masonry");
  });

  it("default k is at least 5", () => {
    expect(DEFAULT_K).toBeGreaterThanOrEqual(5);
  });
});
