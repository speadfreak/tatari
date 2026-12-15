import { describe, it, expect } from "vitest";
import { canTransition, TRANSITIONS, ledgerEffectFor, type QuickJobStatus } from "../state-machine";

describe("Quick Job state machine", () => {
  it("allows the happy path", () => {
    const happy = ["CLAIMING", "CONFIRMED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS", "COMPLETED", "REVIEWED"] as const;
    let cur: QuickJobStatus = "OPEN";
    for (const next of happy) {
      expect(canTransition(cur, next)).toBe(true);
      cur = next;
    }
  });

  it("forbids skipping the confirmation step", () => {
    expect(canTransition("OPEN", "IN_PROGRESS")).toBe(false);
    expect(canTransition("CLAIMING", "COMPLETED")).toBe(false);
    expect(canTransition("ARRIVED", "COMPLETED")).toBe(false);
  });

  it("allows expiry revival (repost)", () => {
    expect(canTransition("EXPIRED", "OPEN")).toBe(true);
  });

  it("terminal states are terminal", () => {
    for (const t of ["CANCELLED_BY_EMPLOYER", "CANCELLED_BY_WORKER", "NO_SHOW_WORKER", "REVIEWED"] as const) {
      expect(TRANSITIONS[t].length === 0 || TRANSITIONS[t].includes("DISPUTED")).toBe(true);
    }
    expect(canTransition("REVIEWED", "OPEN")).toBe(false);
    expect(canTransition("CANCELLED_BY_EMPLOYER", "CONFIRMED")).toBe(false);
  });

  it("maps ledger effects honestly", () => {
    expect(ledgerEffectFor("COMPLETED", "WORKER")).toBe("COMPLETED");
    expect(ledgerEffectFor("NO_SHOW_WORKER", "WORKER")).toBe("NO_SHOW");
    expect(ledgerEffectFor("NO_SHOW_WORKER", "EMPLOYER")).toBeNull();
    expect(ledgerEffectFor("CANCELLED_BY_WORKER", "WORKER")).toBe("CANCELLATION");
    expect(ledgerEffectFor("IN_PROGRESS", "WORKER")).toBeNull();
  });
});
