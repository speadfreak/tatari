import type { WorkerProfile } from "@prisma/client";

/**
 * Reliability score — transparent, appealable, never a silent ban.
 * Inputs are real counters on the worker's ledger (completed, no-shows,
 * cancellations). Rules are published on /trust.
 *
 *   base 100; each no-show −20; each cancellation −8; each completion +3
 *   (cap the recovery at 100). Fresh accounts start at 90 (unproven, not
 *   punished). Levels: 85+ Excellent, 70+ Good, 50+ Building, <50 Limited.
 */

export const RELIABILITY_START = 90;

export function computeReliabilityScore(input: {
  completed?: number | null;
  noShows?: number | null;
  cancellations?: number | null;
}): number {
  const completed = Math.max(0, input.completed ?? 0);
  const noShows = Math.max(0, input.noShows ?? 0);
  const cancellations = Math.max(0, input.cancellations ?? 0);
  if (completed + noShows + cancellations === 0) return RELIABILITY_START;
  const raw = 100 - noShows * 20 - cancellations * 8 + completed * 3;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export type ReliabilityLevel = "EXCELLENT" | "GOOD" | "BUILDING" | "LIMITED" | "NEW";

export function reliabilityLevel(score: number, hasHistory: boolean): ReliabilityLevel {
  if (!hasHistory) return "NEW";
  if (score >= 85) return "EXCELLENT";
  if (score >= 70) return "GOOD";
  if (score >= 50) return "BUILDING";
  return "LIMITED";
}

/** Plain-language consequence shown BEFORE claiming (honesty requirement). */
export function reliabilityHint(level: ReliabilityLevel): string | null {
  switch (level) {
    case "LIMITED":
      return "reliability.limitedHint";
    case "BUILDING":
      return "reliability.buildingHint";
    case "NEW":
      return "reliability.newHint";
    default:
      return null;
  }
}

export function reliabilityFromProfile(p: {
  quickJobsCompleted: number;
  quickJobNoShows: number;
  quickJobCancellations: number;
}): { score: number; level: ReliabilityLevel; hasHistory: boolean } {
  const hasHistory = p.quickJobsCompleted + p.quickJobNoShows + p.quickJobCancellations > 0;
  const score = computeReliabilityScore({
    completed: p.quickJobsCompleted,
    noShows: p.quickJobNoShows,
    cancellations: p.quickJobCancellations,
  });
  return { score, level: reliabilityLevel(score, hasHistory), hasHistory };
}

/** Claim-limit consequence for repeat no-shows (never silent, appealable). */
export function claimAllowed(
  p: Pick<WorkerProfile, "quickJobsCompleted" | "quickJobNoShows" | "quickJobCancellations">,
): { ok: boolean; reason?: "NO_SHOW_LIMIT" } {
  // 3+ no-shows with fewer than 2 completions → temporary claim cooldown.
  if (p.quickJobNoShows >= 3 && p.quickJobsCompleted < 2) {
    return { ok: false, reason: "NO_SHOW_LIMIT" };
  }
  return { ok: true };
}
