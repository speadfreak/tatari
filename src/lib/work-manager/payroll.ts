/**
 * Work Manager payroll — pure calculation and rule helpers.
 *
 * HONESTY RULES (enforced here and in the actions):
 *  - Every amount is a CALCULATION, never a payment. "PAID" is only a
 *    recorded status once BOTH employer and worker acknowledge it.
 *  - Overtime rules are configured by the employer (multiplier + after-hours
 *    threshold); Tatari never invents rates or legal rules.
 *  - Deductions and advances are records the employer enters; they reduce
 *    the calculated net but never below zero.
 */

export type WageType = "HOURLY" | "DAILY" | "PIECE" | "FIXED";

export type PayrollCalcInput = {
  wageType: WageType;
  /** HOURLY: amount per hour. DAILY/FIXED: amount per day/period. PIECE: per unit. */
  rate: number;
  baseHours?: number; // HOURLY
  overtimeHours?: number; // HOURLY, hours beyond the employer's threshold
  otMultiplier?: number; // employer-configured, default 1.5
  otAfterHours?: number; // employer-configured threshold, default 8
  daysWorked?: number; // DAILY / FIXED
  piecesDone?: number; // PIECE
  deductionsEtb?: number;
  advancesEtb?: number;
};

export type PayrollCalcResult = {
  grossEtb: number;
  deductionsEtb: number;
  advancesEtb: number;
  netEtb: number;
  /** Human-readable breakdown lines (bilingual-safe keys, UI translates). */
  lines: Array<{ key: string; amountEtb: number }>;
  error?: string;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function calculatePayrollEntry(input: PayrollCalcInput): PayrollCalcResult {
  const {
    wageType,
    rate,
    baseHours = 0,
    overtimeHours = 0,
    otMultiplier = 1.5,
    otAfterHours = 8,
    daysWorked = 0,
    piecesDone = 0,
    deductionsEtb = 0,
    advancesEtb = 0,
  } = input;

  if (rate < 0) return err("NEGATIVE_RATE");
  if (deductionsEtb < 0 || advancesEtb < 0) return err("NEGATIVE_ADJUSTMENT");
  if (baseHours < 0 || overtimeHours < 0 || daysWorked < 0 || piecesDone < 0) return err("NEGATIVE_QUANTITY");

  let gross = 0;
  const lines: PayrollCalcResult["lines"] = [];

  switch (wageType) {
    case "HOURLY": {
      // Split hours into base vs overtime using the employer's threshold.
      const totalHours = baseHours + overtimeHours;
      if (totalHours <= 0) return err("NO_HOURS");
      const threshold = Math.max(0, otAfterHours);
      const overtime = overtimeHours > 0 ? overtimeHours : Math.max(0, totalHours - threshold);
      const base = Math.max(0, totalHours - overtime);
      const basePay = base * rate;
      const otPay = overtime * rate * Math.max(1, otMultiplier);
      gross = basePay + otPay;
      if (basePay > 0) lines.push({ key: "wm.payroll.line.baseHours", amountEtb: round2(basePay) });
      if (otPay > 0) lines.push({ key: "wm.payroll.line.overtime", amountEtb: round2(otPay) });
      break;
    }
    case "DAILY": {
      if (daysWorked <= 0) return err("NO_DAYS");
      gross = daysWorked * rate;
      lines.push({ key: "wm.payroll.line.days", amountEtb: round2(gross) });
      break;
    }
    case "PIECE": {
      if (piecesDone <= 0) return err("NO_PIECES");
      gross = piecesDone * rate;
      lines.push({ key: "wm.payroll.line.pieces", amountEtb: round2(gross) });
      break;
    }
    case "FIXED": {
      gross = rate;
      lines.push({ key: "wm.payroll.line.fixed", amountEtb: round2(gross) });
      break;
    }
    default:
      return err("UNKNOWN_WAGE_TYPE");
  }

  const deductions = Math.min(deductionsEtb, gross); // never below zero
  const advances = Math.min(advancesEtb, Math.max(0, gross - deductions));
  const net = Math.max(0, gross - deductions - advances);
  if (deductions > 0) lines.push({ key: "wm.payroll.line.deductions", amountEtb: -round2(deductions) });
  if (advances > 0) lines.push({ key: "wm.payroll.line.advances", amountEtb: -round2(advances) });

  return { grossEtb: round2(gross), deductionsEtb: round2(deductions), advancesEtb: round2(advances), netEtb: round2(net), lines };
}

function err(code: string): PayrollCalcResult {
  return { grossEtb: 0, deductionsEtb: 0, advancesEtb: 0, netEtb: 0, lines: [], error: code };
}

/* ------------------------------------------------------------------ */
/* Attendance rules                                                    */
/* ------------------------------------------------------------------ */

export type AttendanceStatus = "PRESENT" | "LATE" | "HALF_DAY" | "ABSENT";

/** Derive status from check-in time vs the shift's planned start. */
export function attendanceStatusFor(
  checkInAt: Date | null,
  plannedStart: string | null, // "HH:MM" — treated as Addis time (UTC+3)
): { status: AttendanceStatus; lateMinutes: number } {
  if (!checkInAt) return { status: "ABSENT", lateMinutes: 0 };
  if (!plannedStart) return { status: "PRESENT", lateMinutes: 0 };
  const [h, m] = plannedStart.split(":").map((v) => parseInt(v, 10));
  if (Number.isNaN(h)) return { status: "PRESENT", lateMinutes: 0 };
  // Shift dates are stored as UTC midnight; plannedStart is Addis time
  // (UTC+3, no DST) — convert to UTC before comparing.
  const planned = new Date(checkInAt);
  planned.setUTCHours(h - 3, m || 0, 0, 0);
  const lateMinutes = Math.max(0, Math.round((checkInAt.getTime() - planned.getTime()) / 60_000));
  if (lateMinutes > 30) return { status: "LATE", lateMinutes };
  return { status: "PRESENT", lateMinutes: 0 };
}

/** Fraction of a standard day an attendance status counts as (for payroll). */
export function dayFractionFor(status: AttendanceStatus): number {
  switch (status) {
    case "PRESENT":
    case "LATE":
      return 1;
    case "HALF_DAY":
      return 0.5;
    case "ABSENT":
      return 0;
  }
}

/* ------------------------------------------------------------------ */
/* Two-sided paid acknowledgment state machine                         */
/* ------------------------------------------------------------------ */

export type PayrollEntryStatus = "DRAFT" | "APPROVED" | "PAID_RECORDED";

/**
 * The ONLY legal path to PAID_RECORDED:
 *   DRAFT -> APPROVED (employer approves the calculated period)
 *   APPROVED + employer confirms paid + worker confirms received -> PAID_RECORDED
 * Any other combination is rejected — money is never "moved" by Tatari.
 */
export function canMarkPaidRecorded(entry: {
  status: PayrollEntryStatus;
  employerConfirmedAt: Date | null;
  workerConfirmedAt: Date | null;
}): { ok: boolean; reason?: string } {
  if (entry.status === "PAID_RECORDED") return { ok: false, reason: "ALREADY_RECORDED" };
  if (entry.status !== "APPROVED") return { ok: false, reason: "NOT_APPROVED" };
  if (!entry.employerConfirmedAt) return { ok: false, reason: "EMPLOYER_NOT_CONFIRMED" };
  if (!entry.workerConfirmedAt) return { ok: false, reason: "WORKER_NOT_CONFIRMED" };
  return { ok: true };
}

export function nextPayrollEntryStatus(
  entry: { status: PayrollEntryStatus; employerConfirmedAt: Date | null; workerConfirmedAt: Date | null },
  side: "EMPLOYER" | "WORKER",
): { status: PayrollEntryStatus; employerConfirmedAt: Date | null; workerConfirmedAt: Date | null; error?: string } {
  if (entry.status === "DRAFT" && side === "EMPLOYER") {
    return { status: "APPROVED", employerConfirmedAt: new Date(), workerConfirmedAt: entry.workerConfirmedAt };
  }
  const updated = {
    ...entry,
    employerConfirmedAt: side === "EMPLOYER" ? new Date() : entry.employerConfirmedAt,
    workerConfirmedAt: side === "WORKER" ? new Date() : entry.workerConfirmedAt,
  };
  const gate = canMarkPaidRecorded(updated);
  if (entry.status === "APPROVED" && gate.ok) {
    return { status: "PAID_RECORDED", employerConfirmedAt: updated.employerConfirmedAt, workerConfirmedAt: updated.workerConfirmedAt };
  }
  return {
    status: entry.status,
    employerConfirmedAt: updated.employerConfirmedAt,
    workerConfirmedAt: updated.workerConfirmedAt,
    error: gate.reason,
  };
}
