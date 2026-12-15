import { describe, it, expect } from "vitest";
import { RuleBasedMatcher, hardFilter, type CandidateWorker } from "../matcher";
import { DEFAULT_QUICK_JOB_CONFIG } from "../config";
import type { QuickJob } from "@prisma/client";

const cfg = DEFAULT_QUICK_JOB_CONFIG;

function fakeJob(over: Partial<QuickJob> = {}): QuickJob {
  return {
    id: "j1", postedById: "emp", orgId: null, categoryId: "c1", note: null,
    workersNeeded: 1, payAmount: 450, payPeriod: "DAY", durationHours: 8,
    startOption: "NOW", startAt: new Date(), city: "Addis Ababa", subCity: "Bole",
    woreda: null, approxLat: 9.0, approxLng: 38.78, radiusKm: 5,
    requiredVerification: 1, toolsProvided: false, safetyNotes: null,
    status: "OPEN", claimWindowMin: 10, claimingUntil: new Date(Date.now() + 600_000),
    autoExtendCount: 0, autoConfirm: false, feeEtb: 0, filledSlots: 0, isSample: false,
    createdAt: new Date(), updatedAt: new Date(), ...over,
  } as QuickJob;
}

function worker(over: Partial<CandidateWorker> = {}): CandidateWorker {
  return {
    userId: "w1", name: "Test", verificationLevel: 2, subCity: "Bole",
    approxLat: null, approxLng: null, availableUntil: new Date(Date.now() + 3600_000),
    expectedDailyPay: 450, experienceYears: 3, quickJobsCompleted: 5,
    quickJobNoShows: 0, quickJobCancellations: 0, opportunitiesNotified: 0,
    lastOpportunityAt: null, ratingAvg: 4.7, skillSlugs: ["pipe-fitting"],
    hasSkillForCategory: true, ...over,
  };
}

describe("RuleBasedMatcher", () => {
  it("ranks closer, verified, reliable workers higher", () => {
    const job = fakeJob({ approxLat: 9.01, approxLng: 38.78 });
    const near = worker({ userId: "near", approxLat: 9.011, approxLng: 38.78 });
    const far = worker({ userId: "far", approxLat: 9.05, approxLng: 38.78, ratingAvg: 3.0, experienceYears: 0 });
    const [first] = new RuleBasedMatcher().rank(job, [near, far], cfg);
    expect(first.workerId).toBe("near");
  });

  it("explains itself — every result carries reasons", () => {
    const [r] = new RuleBasedMatcher().rank(fakeJob(), [worker()], cfg);
    expect(r.reasons.length).toBeGreaterThan(0);
    expect(r.score).toBeGreaterThan(0);
  });

  it("applies the fairness boost to workers with few recent opportunities", () => {
    const boosted = worker({ userId: "boost", opportunitiesNotified: 0 });
    const frequent = worker({ userId: "freq", opportunitiesNotified: 9, lastOpportunityAt: new Date() });
    const [a, b] = new RuleBasedMatcher().rank(fakeJob({ approxLat: null, approxLng: null }), [boosted, frequent], cfg);
    expect(a.workerId).toBe("boost");
    expect(a.fairnessApplied).toBe(true);
    expect(b.fairnessApplied).toBe(false);
  });

  it("hard filters never let an unverified worker through", () => {
    const job = fakeJob({ requiredVerification: 3 });
    expect(hardFilter(job, worker({ verificationLevel: 1 })).ok).toBe(false);
    expect(hardFilter(job, worker({ verificationLevel: 3 })).ok).toBe(true);
    expect(hardFilter(fakeJob(), worker({ availableUntil: new Date(Date.now() - 1000) })).ok).toBe(false);
    expect(hardFilter(fakeJob(), worker({ hasSkillForCategory: false })).ok).toBe(false);
  });

  it("no-shows hurt the score", () => {
    const clean = worker({ userId: "clean" });
    const flaky = worker({ userId: "flaky", quickJobNoShows: 3 });
    const [a, b] = new RuleBasedMatcher().rank(fakeJob({ approxLat: null, approxLng: null }), [flaky, clean], cfg);
    expect(a.workerId).toBe("clean");
  });
});
