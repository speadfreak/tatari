/**
 * Transparent, rule-based matching engine behind a MatchingStrategy
 * interface — an AI strategy can replace it later without touching
 * callers. Scores are explainable: every input contributes a labeled
 * reason shown in the "Why this match" panel.
 *
 * DISCLAIMER (enforced wherever scores display): a match never
 * guarantees qualification, safety or suitability.
 */

export type WorkerLike = {
  subCity?: string | null;
  radiusKm?: number | null;
  experienceYears?: number | null;
  expectedDailyPay?: number | null;
  availability?: string | null;
  verificationLevel?: number;
  skillSlugs?: string[];
};

export type JobLike = {
  subCity?: string | null;
  payMin?: number | null;
  payMax?: number | null;
  jobType?: string;
  categoryId?: string | null;
  categorySlug?: string | null;
};

export type MatchResult = {
  score: number; // 0..100
  reasons: string[];
};

export interface MatchingStrategy {
  readonly name: string;
  score(worker: WorkerLike, job: JobLike): MatchResult;
}

/** Rule-based strategy — v1 default, fully deterministic. */
export class RuleBasedMatching implements MatchingStrategy {
  readonly name = "rule-based-v1";

  score(worker: WorkerLike, job: JobLike): MatchResult {
    const reasons: string[] = [];
    let score = 0;

    // Location proximity (0-25)
    if (!job.subCity || !worker.subCity) {
      score += 12;
      reasons.push("Same city — exact sub-city comparison unavailable");
    } else if (job.subCity === worker.subCity) {
      score += 25;
      reasons.push(`Same sub-city (${job.subCity})`);
    } else {
      score += 10;
      reasons.push(`Different sub-city (${worker.subCity} → ${job.subCity})`);
    }

    // Pay compatibility (0-25)
    if (worker.expectedDailyPay != null && job.payMin != null) {
      if (job.payMax != null && worker.expectedDailyPay > job.payMax) {
        score += 5;
        reasons.push("Expected pay above the job's top of range");
      } else if (worker.expectedDailyPay >= job.payMin) {
        score += 25;
        reasons.push("Expected pay falls inside the job's range");
      } else {
        score += 18;
        reasons.push("Worker's expected pay is below the job minimum (good fit for budget)");
      }
    } else {
      score += 10;
      reasons.push("Pay compatibility unknown — profile or job lacks pay details");
    }

    // Verification level (0-20)
    const level = worker.verificationLevel ?? 0;
    score += Math.min(level * 5, 20);
    if (level >= 3) reasons.push("Skill-verified worker (Tatari Badge level 3+)");
    else if (level >= 1) reasons.push("Phone/identity verified");
    else reasons.push("Unverified profile — request a skills check before hiring");

    // Experience (0-15)
    const years = worker.experienceYears ?? 0;
    score += Math.min(Math.floor(years / 2) * 5, 15);
    if (years >= 4) reasons.push(`${years} years of hands-on experience`);
    else if (years > 0) reasons.push(`${years} years of experience`);

    // Availability (0-15)
    const jobDaily = (job.jobType ?? "").toUpperCase() === "DAILY";
    const av = (worker.availability ?? "").toUpperCase();
    if (jobDaily && (av.includes("DAILY") || av.includes("FULL") || av.includes("WEEKDAYS"))) {
      score += 15;
      reasons.push("Availability matches daily work");
    } else if (av) {
      score += 8;
      reasons.push("Availability declared");
    }

    return {
      score: Math.max(0, Math.min(100, Math.round(score))),
      reasons,
    };
  }
}

let strategy: MatchingStrategy = new RuleBasedMatching();

export function setMatchingStrategy(s: MatchingStrategy) {
  strategy = s;
}

export function getMatchingStrategy(): MatchingStrategy {
  return strategy;
}

export function matchWorkerToJob(worker: WorkerLike, job: JobLike): MatchResult {
  return strategy.score(worker, job);
}

/** Sort workers by match score for a job; pure, no side effects. */
export function rankWorkersForJob(
  workers: (WorkerLike & { id: string })[],
  job: JobLike,
): (MatchResult & { id: string })[] {
  return workers
    .map((w) => ({ id: w.id, ...matchWorkerToJob(w, job) }))
    .sort((a, b) => b.score - a.score);
}
