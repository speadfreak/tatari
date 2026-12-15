/**
 * Quick Job lifecycle — server-enforced state machine with audit hooks.
 *
 * OPEN -> CLAIMING -> CONFIRMED -> EN_ROUTE -> ARRIVED -> IN_PROGRESS
 *      -> COMPLETED -> REVIEWED
 * Terminal/branch states: EXPIRED, CANCELLED_BY_EMPLOYER, CANCELLED_BY_WORKER,
 * NO_SHOW_WORKER, NO_SHOW_EMPLOYER, DISPUTED.
 *
 * Transitions are validated here AND applied transactionally by the actions
 * layer (conditional updateMany guards against races). Every transition is
 * audit-logged by the caller with before/after snapshots.
 */

export type QuickJobStatus =
  | "OPEN"
  | "CLAIMING"
  | "CONFIRMED"
  | "EN_ROUTE"
  | "ARRIVED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "REVIEWED"
  | "EXPIRED"
  | "CANCELLED_BY_EMPLOYER"
  | "CANCELLED_BY_WORKER"
  | "NO_SHOW_WORKER"
  | "NO_SHOW_EMPLOYER"
  | "DISPUTED";

export const TERMINAL_STATUSES: ReadonlySet<QuickJobStatus> = new Set([
  "EXPIRED",
  "CANCELLED_BY_EMPLOYER",
  "CANCELLED_BY_WORKER",
  "NO_SHOW_WORKER",
  "NO_SHOW_EMPLOYER",
  "REVIEWED",
  "DISPUTED",
]);

/**
 * Allowed transitions. Cancelling is possible while nobody is confirmed;
 * disputes may be opened from any post-confirmation state by either side
 * or by admin.
 */
export const TRANSITIONS: Readonly<Record<QuickJobStatus, readonly QuickJobStatus[]>> = {
  OPEN: ["CLAIMING", "EXPIRED", "CANCELLED_BY_EMPLOYER"],
  CLAIMING: ["CONFIRMED", "EXPIRED", "CANCELLED_BY_EMPLOYER"],
  CONFIRMED: ["EN_ROUTE", "ARRIVED", "IN_PROGRESS", "CANCELLED_BY_EMPLOYER", "CANCELLED_BY_WORKER", "NO_SHOW_WORKER", "NO_SHOW_EMPLOYER", "DISPUTED"],
  EN_ROUTE: ["ARRIVED", "CANCELLED_BY_EMPLOYER", "CANCELLED_BY_WORKER", "NO_SHOW_WORKER", "NO_SHOW_EMPLOYER", "DISPUTED"],
  ARRIVED: ["IN_PROGRESS", "CANCELLED_BY_EMPLOYER", "CANCELLED_BY_WORKER", "NO_SHOW_EMPLOYER", "DISPUTED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED_BY_EMPLOYER", "DISPUTED"],
  COMPLETED: ["REVIEWED", "DISPUTED"],
  REVIEWED: [],
  EXPIRED: ["OPEN"], // repost/auto-extend revives the job
  CANCELLED_BY_EMPLOYER: [],
  CANCELLED_BY_WORKER: [],
  NO_SHOW_WORKER: [],
  NO_SHOW_EMPLOYER: [],
  DISPUTED: ["COMPLETED", "CANCELLED_BY_EMPLOYER"], // admin resolution
};

export function canTransition(from: QuickJobStatus, to: QuickJobStatus): boolean {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

/** Human label for the reliability ledger entry a transition produces. */
export function ledgerEffectFor(
  to: QuickJobStatus,
  side: "WORKER" | "EMPLOYER",
): "COMPLETED" | "NO_SHOW" | "CANCELLATION" | null {
  if (to === "COMPLETED") return "COMPLETED";
  if (to === "NO_SHOW_WORKER" && side === "WORKER") return "NO_SHOW";
  if (to === "NO_SHOW_EMPLOYER" && side === "EMPLOYER") return "NO_SHOW";
  if (to === "CANCELLED_BY_WORKER" && side === "WORKER") return "CANCELLATION";
  if (to === "CANCELLED_BY_EMPLOYER" && side === "EMPLOYER") return "CANCELLATION";
  return null;
}
