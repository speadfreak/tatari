/**
 * System 5 — Labor Insights: k-anonymity aggregation engine.
 *
 * PURE + TESTABLE. An aggregate cell is published ONLY when at least k
 * distinct consented workers contributed to it — otherwise the cell is
 * suppressed entirely. Approximate attributes only: sub-city and trade,
 * never woreda, never GPS, never free-text. The engine never re-identifies:
 * if a metric would single anyone out, the metric is dropped, not masked.
 */

export const DEFAULT_K = 5;

export type WorkerRow = {
  userId: string;
  subCity: string | null;
  tradeSlug: string | null;
  expectedDailyPay: number | null;
  experienceYears: number | null;
  quickJobsCompleted: number;
};

export type CellKey = { subCity: string; tradeSlug: string };

export type AggregatedCell = {
  subCity: string;
  tradeSlug: string;
  workers: number;
  /** Median of expected daily pay among contributors — null when too sparse. */
  medianDailyPayEtb: number | null;
  /** Mean experience in years, rounded — null when too sparse. */
  meanExperienceYears: number | null;
  /** Median completed quick jobs — null when too sparse. */
  medianQuickJobsCompleted: number | null;
};

export type SnapshotResult = {
  cells: AggregatedCell[];
  suppressedCells: number;
  contributingWorkers: number;
  k: number;
};

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const m = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  return Math.round(m * 100) / 100;
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  const sum = values.reduce((a, b) => a + b, 0);
  return Math.round((sum / values.length) * 10) / 10;
}

function isUsableCell(cell: AggregatedCell, k: number): boolean {
  if (cell.workers < k) return false;
  // A median computed from fewer than k values can single someone out.
  if (cell.medianDailyPayEtb !== null && cell.workers < k) return false;
  if (cell.meanExperienceYears !== null && cell.workers < k) return false;
  return true;
}

/**
 * Aggregate consented worker rows into k-anonymous cells. Rows that are
 * too sparse to describe without identifying anyone are suppressed and
 * counted in suppressedCells.
 */
export function aggregateInsights(rows: WorkerRow[], k: number = DEFAULT_K): SnapshotResult {
  const usable = rows.filter((r) => r.subCity && r.tradeSlug);
  const byCell = new Map<string, WorkerRow[]>();
  for (const r of usable) {
    const key = `${r.subCity}|${r.tradeSlug}`;
    const list = byCell.get(key) ?? [];
    list.push(r);
    byCell.set(key, list);
  }

  const cells: AggregatedCell[] = [];
  let suppressed = 0;
  for (const [key, list] of byCell) {
    const [subCity, tradeSlug] = key.split("|");
    const pays = list.map((r) => r.expectedDailyPay).filter((v): v is number => v !== null && v > 0);
    const exps = list.map((r) => r.experienceYears).filter((v): v is number => v !== null);
    const jobs = list.map((r) => r.quickJobsCompleted);
    const cell: AggregatedCell = {
      subCity,
      tradeSlug,
      workers: list.length,
      medianDailyPayEtb: pays.length >= k ? median(pays) : null,
      meanExperienceYears: exps.length >= k ? mean(exps) : null,
      medianQuickJobsCompleted: jobs.length >= k ? median(jobs) : null,
    };
    if (isUsableCell(cell, k)) cells.push(cell);
    else suppressed += 1;
  }

  return {
    cells,
    suppressedCells: suppressed,
    contributingWorkers: usable.length,
    k,
  };
}

/** Deterministic scope hash for the snapshot unique key. */
export function scopeHash(scope: { subCity?: string; tradeSlug?: string }): string {
  const parts: string[] = [];
  if (scope.subCity) parts.push(`subCity=${scope.subCity}`);
  if (scope.tradeSlug) parts.push(`trade=${scope.tradeSlug}`);
  return parts.length > 0 ? parts.join("|") : "ALL";
}

/**
 * Consent is per-purpose and revocable. Rows from users without an active
 * consent for purpose ANON_STATS NEVER enter aggregation — enforced by the
 * query that loads rows, and re-checked here as defense in depth.
 */
export function filterConsentedRows(rows: WorkerRow[], consentedUserIds: Set<string>): WorkerRow[] {
  return rows.filter((r) => consentedUserIds.has(r.userId));
}
