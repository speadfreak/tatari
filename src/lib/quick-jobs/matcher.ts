import type { Prisma, QuickJob } from "@prisma/client";
import { distanceKm, travelMinutes } from "./geo";
import { computeReliabilityScore, RELIABILITY_START } from "./reliability";
import type { QuickJobConfig, QuickJobWeights } from "./config";

/**
 * QuickJobMatcher — modular, transparent, testable ranking behind a
 * strategy interface. The RULE-BASED strategy is the source of truth;
 * an AI strategy may later RE-RANK candidates but can never add someone
 * who fails a hard constraint (verification, blocks, availability).
 *
 * Every score is explainable: each weighted input contributes a labeled
 * reason string (bilingual keys resolved by the UI layer).
 *
 * DISCLAIMER enforced at every display point: a match never guarantees
 * qualification, safety or suitability.
 */

export type CandidateWorker = {
  userId: string;
  name: string;
  verificationLevel: number;
  subCity: string | null;
  approxLat: number | null;
  approxLng: number | null;
  availableUntil: Date | null;
  expectedDailyPay: number | null;
  experienceYears: number;
  quickJobsCompleted: number;
  quickJobNoShows: number;
  quickJobCancellations: number;
  opportunitiesNotified: number;
  lastOpportunityAt: Date | null;
  ratingAvg: number | null; // 0..5, null = no reviews yet
  skillSlugs: string[];
  hasSkillForCategory: boolean;
};

export type MatchCandidate = {
  workerId: string;
  score: number; // 0..100
  distanceKm: number | null;
  travelMin: number | null;
  reasons: string[]; // i18n keys + params, rendered by the UI
  fairnessApplied: boolean;
};

export interface MatcherStrategy {
  readonly name: string;
  rank(job: QuickJob, candidates: CandidateWorker[], config: QuickJobConfig): MatchCandidate[];
}

type HardFilterResult = { ok: true } | { ok: false; reason: string };

/** Hard constraints — no strategy can override these. */
export function hardFilter(job: QuickJob, w: CandidateWorker, now = new Date()): HardFilterResult {
  if (w.verificationLevel < job.requiredVerification) return { ok: false, reason: "hard.verification" };
  if (w.availableUntil && w.availableUntil.getTime() < now.getTime()) return { ok: false, reason: "hard.availability" };
  if (!w.hasSkillForCategory) return { ok: false, reason: "hard.skill" };
  return { ok: true };
}

function norm(v: number, min: number, max: number): number {
  if (max <= min) return 1;
  return Math.max(0, Math.min(1, (v - min) / (max - min)));
}

export class RuleBasedMatcher implements MatcherStrategy {
  readonly name = "rule-based-v1";

  rank(job: QuickJob, candidates: CandidateWorker[], config: QuickJobConfig): MatchCandidate[] {
    const now = Date.now();
    const weights = config.weights as QuickJobWeights;
    const weightSum = Object.values(weights).reduce((a, b) => a + b, 0) || 1;

    const results: MatchCandidate[] = [];
    for (const w of candidates) {
      const hf = hardFilter(job, w, new Date(now));
      if (!hf.ok) continue;

      const reasons: string[] = [];
      let score = 0;

      // 1. Distance + travel time
      const km = distanceKm(w, job);
      const distScore = km == null ? 0.5 : 1 - norm(km, 0, Math.max(2, job.radiusKm));
      score += distScore * weights.distance;
      const tmin = travelMinutes(km);
      if (km != null) reasons.push(`reason.distance:${km.toFixed(1)}:${tmin ?? ""}`);
      else if (w.subCity && w.subCity === job.subCity) reasons.push("reason.sameSubCity");

      // 2. Skill match (verified by category skill presence) + experience
      const skillScore = w.hasSkillForCategory ? 1 : 0;
      const expScore = norm(Math.min(w.experienceYears, 10), 0, 10) * 0.3;
      score += Math.min(1, skillScore * 0.7 + expScore) * weights.skillMatch;
      if (skillScore > 0) reasons.push(`reason.skillMatch:${w.experienceYears}`);

      // 3. Verification
      const verScore = Math.min(1, w.verificationLevel / Math.max(1, job.requiredVerification + 1));
      score += verScore * weights.verification;
      if (w.verificationLevel >= 3) reasons.push("reason.verified3");

      // 4. Rating (recency handled by review timestamps in aggregation)
      const ratingScore = w.ratingAvg == null ? 0.5 : norm(w.ratingAvg, 2.5, 5);
      score += ratingScore * weights.rating;
      if (w.ratingAvg != null && w.ratingAvg >= 4.5) reasons.push(`reason.rating:${w.ratingAvg.toFixed(1)}`);

      // 5. Reliability (completion rate, no-shows)
      const rel = computeReliabilityScore({
        completed: w.quickJobsCompleted,
        noShows: w.quickJobNoShows,
        cancellations: w.quickJobCancellations,
      });
      const relScore = norm(rel, RELIABILITY_START - 40, 100);
      score += relScore * weights.reliability;
      if (rel >= 85) reasons.push(`reason.reliability:${rel}`);

      // 6. Pay compatibility (worker's expectation within ±40% of offer)
      let payScore = 0.5;
      if (w.expectedDailyPay && job.payPeriod === "DAY") {
        const ratio = job.payAmount / Math.max(1, w.expectedDailyPay);
        payScore = ratio >= 0.9 ? 1 : ratio >= 0.6 ? 0.6 : ratio >= 0.4 ? 0.3 : 0;
        if (payScore === 0) reasons.push("reason.payBelowExpectation");
        else reasons.push("reason.payCompatible");
      } else {
        payScore = 0.5;
      }
      score += payScore * weights.payCompatibility;

      // 7. Response speed (small weight only — never the deciding factor)
      const respondedBefore = w.quickJobsCompleted > 0;
      score += (respondedBefore ? 0.7 : 0.4) * weights.responseSpeed;

      // 8. Fairness boost — workers who received fewer opportunities recently
      let fairnessApplied = false;
      if (config.weights.fairness > 0) {
        const windowStart = now - config.fairnessBoostDays * 86400_000;
        const recent = w.lastOpportunityAt && w.lastOpportunityAt.getTime() > windowStart ? w.opportunitiesNotified : 0;
        const boost = 1 - norm(Math.min(recent, 10), 0, 10);
        score += boost * weights.fairness;
        if (recent <= 1) {
          fairnessApplied = true;
          reasons.push("reason.fairness");
        }
      }

      results.push({
        workerId: w.userId,
        score: Math.round((score / weightSum) * 1000) / 10, // 0..100, 1 decimal
        distanceKm: km == null ? null : Math.round(km * 10) / 10,
        travelMin: tmin,
        reasons,
        fairnessApplied,
      });
    }

    results.sort((a, b) => b.score - a.score);
    return results;
  }
}

export function getMatcher(): MatcherStrategy {
  // Strategy selection point — AI re-ranking plugs in here (Phase 2)
  // without changing callers. Only re-ranks; hard filters stay.
  return new RuleBasedMatcher();
}
