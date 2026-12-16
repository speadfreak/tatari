import { describe, it, expect } from "vitest";
import {
  calculatePayrollEntry,
  attendanceStatusFor,
  dayFractionFor,
  canMarkPaidRecorded,
  nextPayrollEntryStatus,
} from "@/lib/work-manager/payroll";
import { projectCan } from "@/lib/work-manager/access";

/* ------------------------------------------------------------------ */
/* Payroll calculations — records, never money movement                */
/* ------------------------------------------------------------------ */

describe("calculatePayrollEntry", () => {
  it("hourly: splits base vs overtime at the employer threshold", () => {
    // 10h day, rate 100/h, OT after 8h at 1.5x -> 8*100 + 2*150 = 1100
    const r = calculatePayrollEntry({ wageType: "HOURLY", rate: 100, baseHours: 10, otMultiplier: 1.5, otAfterHours: 8 });
    expect(r.error).toBeUndefined();
    expect(r.grossEtb).toBe(1100);
    expect(r.netEtb).toBe(1100);
  });

  it("hourly: explicit overtime hours are used directly", () => {
    const r = calculatePayrollEntry({ wageType: "HOURLY", rate: 100, baseHours: 8, overtimeHours: 3, otMultiplier: 2, otAfterHours: 8 });
    expect(r.grossEtb).toBe(800 + 3 * 200);
  });

  it("daily: multiplies days by rate", () => {
    const r = calculatePayrollEntry({ wageType: "DAILY", rate: 450, daysWorked: 5 });
    expect(r.grossEtb).toBe(2250);
  });

  it("piece-rate: multiplies pieces by rate", () => {
    const r = calculatePayrollEntry({ wageType: "PIECE", rate: 30, piecesDone: 12 });
    expect(r.grossEtb).toBe(360);
  });

  it("fixed: gross equals the rate", () => {
    const r = calculatePayrollEntry({ wageType: "FIXED", rate: 5000 });
    expect(r.grossEtb).toBe(5000);
  });

  it("deductions and advances reduce net but never below zero", () => {
    const r = calculatePayrollEntry({ wageType: "DAILY", rate: 200, daysWorked: 2, deductionsEtb: 300, advancesEtb: 500 });
    // gross 400; deductions 300; advance capped to the remaining 100 -> net 0
    expect(r.deductionsEtb).toBe(300);
    expect(r.advancesEtb).toBe(100);
    expect(r.netEtb).toBe(0);
    const r2 = calculatePayrollEntry({ wageType: "DAILY", rate: 200, daysWorked: 1, deductionsEtb: 500 });
    expect(r2.netEtb).toBe(0);
    expect(r2.grossEtb).toBe(200);
  });

  it("rejects negative inputs honestly", () => {
    expect(calculatePayrollEntry({ wageType: "DAILY", rate: -5, daysWorked: 1 }).error).toBe("NEGATIVE_RATE");
    expect(calculatePayrollEntry({ wageType: "DAILY", rate: 100, daysWorked: 1, deductionsEtb: -1 }).error).toBe("NEGATIVE_ADJUSTMENT");
    expect(calculatePayrollEntry({ wageType: "HOURLY", rate: 100, baseHours: 0 }).error).toBe("NO_HOURS");
  });
});

/* ------------------------------------------------------------------ */
/* Attendance rules                                                    */
/* ------------------------------------------------------------------ */

describe("attendance rules", () => {
  it("marks late only after the 30-minute grace", () => {
    // Shift planned 08:00 Addis (UTC+3) => 05:00 UTC on the same UTC day.
    const checkIn = new Date("2026-12-17T05:20:00.000Z");
    expect(attendanceStatusFor(checkIn, "08:00")).toEqual({ status: "PRESENT", lateMinutes: 0 });
    const late = new Date("2026-12-17T05:45:00.000Z");
    expect(attendanceStatusFor(late, "08:00")).toEqual({ status: "LATE", lateMinutes: 45 });
  });

  it("absent when no check-in, present when no planned start", () => {
    expect(attendanceStatusFor(null, "08:00").status).toBe("ABSENT");
    expect(attendanceStatusFor(new Date(), null).status).toBe("PRESENT");
  });

  it("day fractions: full for present/late, half for half-day, zero for absent", () => {
    expect(dayFractionFor("PRESENT")).toBe(1);
    expect(dayFractionFor("LATE")).toBe(1);
    expect(dayFractionFor("HALF_DAY")).toBe(0.5);
    expect(dayFractionFor("ABSENT")).toBe(0);
  });
});

/* ------------------------------------------------------------------ */
/* Two-sided paid acknowledgment — the honesty gate                    */
/* ------------------------------------------------------------------ */

describe("payroll paid-recorded state machine", () => {
  it("never marks paid without employer approval AND worker confirmation", () => {
    expect(canMarkPaidRecorded({ status: "DRAFT", employerConfirmedAt: null, workerConfirmedAt: null }).ok).toBe(false);
    expect(canMarkPaidRecorded({ status: "APPROVED", employerConfirmedAt: new Date(), workerConfirmedAt: null }).ok).toBe(false);
    expect(canMarkPaidRecorded({ status: "APPROVED", employerConfirmedAt: null, workerConfirmedAt: new Date() }).ok).toBe(false);
    expect(
      canMarkPaidRecorded({ status: "APPROVED", employerConfirmedAt: new Date(), workerConfirmedAt: new Date() }).ok,
    ).toBe(true);
    expect(canMarkPaidRecorded({ status: "PAID_RECORDED", employerConfirmedAt: new Date(), workerConfirmedAt: new Date() }).ok).toBe(false);
  });

  it("employer side: DRAFT -> APPROVED on employer confirm", () => {
    const r = nextPayrollEntryStatus({ status: "DRAFT", employerConfirmedAt: null, workerConfirmedAt: null }, "EMPLOYER");
    expect(r.status).toBe("APPROVED");
    expect(r.employerConfirmedAt).not.toBeNull();
  });

  it("worker side: APPROVED + both confirmed -> PAID_RECORDED", () => {
    const r = nextPayrollEntryStatus(
      { status: "APPROVED", employerConfirmedAt: new Date(), workerConfirmedAt: null },
      "WORKER",
    );
    expect(r.status).toBe("PAID_RECORDED");
    expect(r.workerConfirmedAt).not.toBeNull();
  });

  it("worker side: DRAFT stays DRAFT with WORKER_NOT_CONFIRMED-style gate error", () => {
    const r = nextPayrollEntryStatus({ status: "DRAFT", employerConfirmedAt: null, workerConfirmedAt: null }, "WORKER");
    expect(r.status).toBe("DRAFT");
    expect(r.error).toBeTruthy();
  });
});

/* ------------------------------------------------------------------ */
/* Project-level RBAC matrix                                           */
/* ------------------------------------------------------------------ */

describe("project RBAC", () => {
  it("owner can do everything", () => {
    for (const p of ["project.view", "payroll.manage", "payroll.approve", "crew.manage", "attendance.edit"] as const) {
      expect(projectCan("OWNER", p)).toBe(true);
    }
  });

  it("accountant sees and manages payroll but cannot mark attendance", () => {
    expect(projectCan("ACCOUNTANT", "payroll.manage")).toBe(true);
    expect(projectCan("ACCOUNTANT", "payroll.approve")).toBe(true);
    expect(projectCan("ACCOUNTANT", "attendance.mark")).toBe(false);
    expect(projectCan("ACCOUNTANT", "crew.manage")).toBe(false);
  });

  it("foreman marks attendance but cannot manage payroll", () => {
    expect(projectCan("FOREMAN", "attendance.mark")).toBe(true);
    expect(projectCan("FOREMAN", "payroll.manage")).toBe(false);
    expect(projectCan("FOREMAN", "payroll.approve")).toBe(false);
  });

  it("viewer is read-only", () => {
    expect(projectCan("VIEWER", "project.view")).toBe(true);
    expect(projectCan("VIEWER", "payroll.view")).toBe(true);
    expect(projectCan("VIEWER", "task.manage")).toBe(false);
    expect(projectCan("VIEWER", "attendance.mark")).toBe(false);
  });
});
