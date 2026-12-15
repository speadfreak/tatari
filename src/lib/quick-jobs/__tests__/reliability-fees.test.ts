import { describe, it, expect } from "vitest";
import { computeReliabilityScore, claimAllowed, reliabilityLevel } from "../reliability";
import { estimateJobValueEtb, computeUrgencyFee, DEFAULT_URGENCY_FEE } from "@/lib/fees";

describe("Reliability score", () => {
  it("fresh workers start at 90 (unproven, not punished)", () => {
    expect(computeReliabilityScore({ completed: 0, noShows: 0, cancellations: 0 })).toBe(90);
  });
  it("completions push toward 100", () => {
    expect(computeReliabilityScore({ completed: 4, noShows: 0, cancellations: 0 })).toBe(100);
  });
  it("no-shows bite harder than cancellations", () => {
    expect(computeReliabilityScore({ completed: 0, noShows: 1, cancellations: 0 })).toBe(80);
    expect(computeReliabilityScore({ completed: 0, noShows: 0, cancellations: 1 })).toBe(92);
  });
  it("never goes below zero", () => {
    expect(computeReliabilityScore({ completed: 0, noShows: 10, cancellations: 5 })).toBe(0);
  });
  it("3 no-shows with <2 completions → temporary claim limit", () => {
    expect(claimAllowed({ quickJobsCompleted: 0, quickJobNoShows: 3, quickJobCancellations: 0 }).ok).toBe(false);
    expect(claimAllowed({ quickJobsCompleted: 2, quickJobNoShows: 3, quickJobCancellations: 0 }).ok).toBe(true);
    expect(claimAllowed({ quickJobsCompleted: 0, quickJobNoShows: 2, quickJobCancellations: 0 }).ok).toBe(true);
  });
  it("levels are honest", () => {
    expect(reliabilityLevel(90, false)).toBe("NEW");
    expect(reliabilityLevel(95, true)).toBe("EXCELLENT");
    expect(reliabilityLevel(75, true)).toBe("GOOD");
    expect(reliabilityLevel(55, true)).toBe("BUILDING");
    expect(reliabilityLevel(20, true)).toBe("LIMITED");
  });
});

describe("Fees (honest money)", () => {
  it("estimates job value from pay × slots × duration", () => {
    expect(estimateJobValueEtb({ payAmount: 100, payPeriod: "HOUR", workersNeeded: 2, durationHours: 8 })).toBe(1600);
    expect(estimateJobValueEtb({ payAmount: 450, payPeriod: "DAY", workersNeeded: 3 })).toBe(1350);
  });
  it("urgency fee is OFF by default — workers never pay", () => {
    expect(DEFAULT_URGENCY_FEE.enabled).toBe(false);
    const v = estimateJobValueEtb({ payAmount: 450, payPeriod: "DAY", workersNeeded: 1, durationHours: 8 });
    expect(computeUrgencyFee(v, DEFAULT_URGENCY_FEE).feeEtb).toBe(0);
  });
  it("when enabled, flat + percent are computed and rounded", () => {
    const r = computeUrgencyFee(1000, { enabled: true, flatEtb: 25, percent: 2 });
    expect(r.feeEtb).toBe(45);
    expect(r.enabled).toBe(true);
  });
});
