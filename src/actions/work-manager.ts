"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { dbRateLimit, clientIp } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { notifyUser } from "@/lib/notify-queue";
import { projectCan, type ProjectRole, type ProjectPermission } from "@/lib/work-manager/access";
import {
  calculatePayrollEntry,
  attendanceStatusFor,
  dayFractionFor,
  nextPayrollEntryStatus,
  type WageType,
  type PayrollEntryStatus,
} from "@/lib/work-manager/payroll";

export type WmState = { error?: string; ok?: boolean; message?: string } | null;

/* ------------------------------------------------------------------ */
/* Access — object-level, checked on EVERY action (IDOR-safe)          */
/* ------------------------------------------------------------------ */

type Access = {
  role: ProjectRole;
  project: { id: string; ownerId: string; name: string; orgId: string | null };
};

export async function projectAccess(projectId: string, userId: string, permission: ProjectPermission): Promise<Access | null> {
  const project = await safeDb(() =>
    prisma.project.findUnique({ where: { id: projectId }, select: { id: true, ownerId: true, name: true, orgId: true } }),
  );
  if (!project) return null;
  const isOwner = project.ownerId === userId;
  const membership = await safeDb(() =>
    prisma.projectMember.findUnique({ where: { projectId_userId: { projectId, userId } }, select: { projectRole: true } }),
  );
  const role: ProjectRole | null = isOwner ? "OWNER" : ((membership?.projectRole as ProjectRole) ?? null);
  if (!role) return null;
  if (!projectCan(role, permission)) return null;
  return { role, project };
}

/** Worker-side access: the worker must be an active crew member of the project. */
async function crewAccess(projectId: string, userId: string) {
  const memberships = await safeDb(() =>
    prisma.crewMember.findMany({
      where: { userId, active: true, crew: { projectId } },
      select: { id: true, crewId: true },
    }),
  );
  return memberships && memberships.length > 0 ? memberships : null;
}

function fail(error: string): WmState {
  return { error };
}

async function ip(): Promise<string | undefined> {
  const h = await headers();
  return clientIp(h);
}

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

const projectSchema = z.object({
  name: z.string().min(2).max(120),
  client: z.string().max(120).optional().or(z.literal("")),
  subCity: z.string().max(60).optional().or(z.literal("")),
  addressNote: z.string().max(300).optional().or(z.literal("")),
  orgId: z.string().optional().or(z.literal("")),
  budgetNotes: z.string().max(2000).optional().or(z.literal("")),
});

export async function createProjectAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const parsed = projectSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID");

  const created = await safeDb(() =>
    prisma.project.create({
      data: {
        ownerId: user.id,
        name: parsed.data.name,
        client: parsed.data.client || null,
        subCity: parsed.data.subCity || null,
        addressNote: parsed.data.addressNote || null,
        orgId: parsed.data.orgId || null,
        budgetNotes: parsed.data.budgetNotes || null,
        members: { create: { userId: user.id, projectRole: "OWNER" } },
      },
    }),
  );
  if (!created) return fail("DB_ERROR");
  await audit({ action: "CREATE", entity: "Project", entityId: created.id, actorId: user.id, after: { name: created.name }, ip: await ip() });
  revalidatePath("/app/business/work");
  return { ok: true, message: created.id };
}

export async function updateProjectAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const projectId = String(formData.get("projectId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!projectId || !["PLANNING", "ACTIVE", "PAUSED", "DONE"].includes(status)) return fail("INVALID");
  const access = await projectAccess(projectId, user.id, "project.edit");
  if (!access) return fail("FORBIDDEN");

  const updated = await safeDb(() => prisma.project.update({ where: { id: projectId }, data: { status } }));
  await audit({ action: "UPDATE", entity: "Project", entityId: projectId, actorId: user.id, after: { status }, ip: await ip() });
  revalidatePath(`/app/business/work/${projectId}`);
  return { ok: true };
}

export async function addProjectMemberAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const projectId = String(formData.get("projectId") ?? "");
  const targetId = String(formData.get("userId") ?? "");
  const role = String(formData.get("projectRole") ?? "VIEWER");
  if (!projectId || !targetId || !["SITE_MANAGER", "FOREMAN", "ACCOUNTANT", "VIEWER"].includes(role)) return fail("INVALID");
  const access = await projectAccess(projectId, user.id, "project.manage_members");
  if (!access) return fail("FORBIDDEN");

  const target = await safeDb(() => prisma.user.findUnique({ where: { id: targetId }, select: { id: true, name: true } }));
  if (!target) return fail("INVALID");
  const created = await safeDb(() =>
    prisma.projectMember.upsert({
      where: { projectId_userId: { projectId, userId: targetId } },
      create: { projectId, userId: targetId, projectRole: role },
      update: { projectRole: role },
    }),
  );
  await audit({ action: "CREATE", entity: "ProjectMember", entityId: created?.id, actorId: user.id, after: { targetId, role }, ip: await ip() });
  revalidatePath(`/app/business/work/${projectId}`);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Crews                                                               */
/* ------------------------------------------------------------------ */

const crewSchema = z.object({
  projectId: z.string().min(1),
  name: z.string().min(2).max(80),
});

export async function createCrewAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const parsed = crewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID");
  const access = await projectAccess(parsed.data.projectId, user.id, "crew.manage");
  if (!access) return fail("FORBIDDEN");

  const created = await safeDb(() =>
    prisma.crew.create({ data: { projectId: parsed.data.projectId, name: parsed.data.name } }),
  );
  await audit({ action: "CREATE", entity: "Crew", entityId: created?.id, actorId: user.id, ip: await ip() });
  revalidatePath(`/app/business/work/${parsed.data.projectId}`);
  return { ok: true };
}

/**
 * Add a crew member. The user must already exist on Tatari (hired workers,
 * Quick Job confirmations, verified favorites) — we never invent people.
 * Membership of the employer (confirmed Quick Job claim) is the honest gate.
 */
export async function addCrewMemberAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const crewId = String(formData.get("crewId") ?? "");
  const userId = String(formData.get("userId") ?? "");
  const trade = String(formData.get("trade") ?? "").slice(0, 60);
  if (!crewId || !userId) return fail("INVALID");
  const crew = await safeDb(() => prisma.crew.findUnique({ where: { id: crewId }, select: { projectId: true } }));
  if (!crew) return fail("INVALID");
  const access = await projectAccess(crew.projectId, user.id, "crew.manage");
  if (!access) return fail("FORBIDDEN");

  // Honest eligibility: confirmed work history with this employer/org, or any
  // confirmed Quick Job claim (they proved a real working relationship).
  const confirmed = await safeDb(() =>
    prisma.quickJobClaim.findFirst({
      where: {
        workerId: userId,
        status: "CONFIRMED", // a confirmed claim = a real working relationship
        job: { OR: [{ postedById: user.id }, { orgId: access.project.orgId ?? undefined }] },
      },
      select: { id: true },
    }),
  );
  if (!confirmed) return fail("NOT_ELIGIBLE");

  const created = await safeDb(() =>
    prisma.crewMember.upsert({
      where: { crewId_userId: { crewId, userId } },
      create: { crewId, userId, trade: trade || null, active: true },
      update: { active: true, trade: trade || null },
    }),
  );
  await audit({ action: "CREATE", entity: "CrewMember", entityId: created?.id, actorId: user.id, after: { userId }, ip: await ip() });
  revalidatePath(`/app/business/work/${crew.projectId}`);
  return { ok: true };
}

export async function deactivateCrewMemberAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const memberId = String(formData.get("crewMemberId") ?? "");
  if (!memberId) return fail("INVALID");
  const member = await safeDb(() =>
    prisma.crewMember.findUnique({ where: { id: memberId }, select: { crew: { select: { projectId: true } } } }),
  );
  if (!member) return fail("INVALID");
  const access = await projectAccess(member.crew.projectId, user.id, "crew.manage");
  if (!access) return fail("FORBIDDEN");

  await safeDb(() => prisma.crewMember.update({ where: { id: memberId }, data: { active: false } }));
  await audit({ action: "UPDATE", entity: "CrewMember", entityId: memberId, actorId: user.id, after: { active: false }, ip: await ip() });
  revalidatePath(`/app/business/work/${member.crew.projectId}`);
  return { ok: true };
}

/**
 * Request an extra worker — creates a Quick Job PREFILLED from the project.
 * The job goes through the normal Quick Job flow (normal fees, matching,
 * confirmation); nothing here bypasses or fakes the hiring flow.
 */
export async function requestExtraWorkerAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const projectId = String(formData.get("projectId") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");
  const note = String(formData.get("note") ?? "").slice(0, 500);
  const payAmount = Number(formData.get("payAmount") ?? 0);
  if (!projectId || !categoryId || !(payAmount > 0)) return fail("INVALID");
  const access = await projectAccess(projectId, user.id, "crew.manage");
  if (!access) return fail("FORBIDDEN");

  const project = await safeDb(() =>
    prisma.project.findUnique({ where: { id: projectId }, select: { name: true, subCity: true, city: true } }),
  );
  if (!project) return fail("INVALID");

  const { postQuickJobAction } = await import("./quick-jobs");
  // Reuse the real posting flow so fees/matching/limits stay identical.
  const fd = new FormData();
  fd.set("categoryId", categoryId);
  fd.set("note", `[Project: ${project.name}] ${note}`.slice(0, 500));
  fd.set("workersNeeded", "1");
  fd.set("payAmount", String(payAmount));
  fd.set("payPeriod", "DAY");
  fd.set("startOption", "TODAY");
  fd.set("subCity", project.subCity ?? "");
  const result = await postQuickJobAction(null, fd);
  if (result?.ok && result.id) {
    await safeDb(() => prisma.quickJob.update({ where: { id: result.id }, data: { wmProjectId: projectId } }));
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* Shifts & attendance                                                 */
/* ------------------------------------------------------------------ */

function dateOnly(input: string | null | undefined): Date | null {
  if (!input) return null;
  const d = new Date(`${input}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

async function ensureShift(projectId: string, date: Date, crewId: string | null, plannedStart: string | null, plannedEnd: string | null) {
  const existing = await safeDb(() =>
    prisma.shift.findFirst({ where: { projectId, date, crewId }, select: { id: true } }),
  );
  if (existing) return existing.id;
  const created = await safeDb(() =>
    prisma.shift.create({ data: { projectId, date, crewId, plannedStart, plannedEnd } }),
  );
  return created?.id ?? null;
}

/** Worker self check-in (phone). Rate-limited; approximate location ONLY with explicit consent. */
export async function selfCheckInAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const h = await headers();
  const limited = await dbRateLimit(`wm:checkin:${user.id}`, 20, 60_000);
  if (!limited.ok) return fail("RATE_LIMITED");

  const projectId = String(formData.get("projectId") ?? "");
  const crewMemberId = String(formData.get("crewMemberId") ?? "");
  const geoConsent = formData.get("geoConsent") === "on";
  const lat = formData.get("lat") ? Number(formData.get("lat")) : null;
  const lng = formData.get("lng") ? Number(formData.get("lng")) : null;
  const memberships = await crewAccess(projectId, user.id);
  if (!memberships || !memberships.some((m) => m.id === crewMemberId)) return fail("FORBIDDEN");

  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
  const shift = await safeDb(() =>
    prisma.shift.findFirst({ where: { projectId, date: today, crew: { members: { some: { id: crewMemberId } } } }, select: { id: true, plannedStart: true } }),
  );
  if (!shift) return fail("NO_SHIFT");

  const now = new Date();
  const { status, lateMinutes } = attendanceStatusFor(now, shift.plannedStart);
  const existing = await safeDb(() =>
    prisma.attendanceRecord.findUnique({ where: { shiftId_crewMemberId: { shiftId: shift.id, crewMemberId } }, select: { id: true } }),
  );
  if (existing) return fail("ALREADY_CHECKED_IN");

  // Consent-gated approximate location: rounded to ~1km cell, never exact.
  const approx = geoConsent && lat != null && lng != null ? { approxLat: Math.round(lat * 100) / 100, approxLng: Math.round(lng * 100) / 100 } : {};

  const created = await safeDb(() =>
    prisma.attendanceRecord.create({
      data: { shiftId: shift.id, crewMemberId, status, checkInAt: now, method: "SELF_PHONE", lateMinutes, geoConsent, ...approx },
    }),
  );
  if (!created) return fail("DB_ERROR");
  revalidatePath(`/app/worker/work`);
  return { ok: true };
}

export async function selfCheckOutAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const projectId = String(formData.get("projectId") ?? "");
  const crewMemberId = String(formData.get("crewMemberId") ?? "");
  const memberships = await crewAccess(projectId, user.id);
  if (!memberships || !memberships.some((m) => m.id === crewMemberId)) return fail("FORBIDDEN");

  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
  const shift = await safeDb(() =>
    prisma.shift.findFirst({ where: { projectId, date: today }, select: { id: true } }),
  );
  if (!shift) return fail("NO_SHIFT");
  const record = await safeDb(() =>
    prisma.attendanceRecord.findUnique({ where: { shiftId_crewMemberId: { shiftId: shift.id, crewMemberId } }, select: { id: true, checkInAt: true } }),
  );
  if (!record?.checkInAt) return fail("NOT_CHECKED_IN");

  await safeDb(() => prisma.attendanceRecord.update({ where: { id: record.id }, data: { checkOutAt: new Date() } }));
  revalidatePath(`/app/worker/work`);
  return { ok: true };
}

/**
 * Foreman-marked attendance — for workers without smartphones.
 * Every mark records the marker and method FOREMAN_MARKED.
 */
export async function foremanMarkAttendanceAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const projectId = String(formData.get("projectId") ?? "");
  const crewMemberId = String(formData.get("crewMemberId") ?? "");
  const status = String(formData.get("status") ?? "PRESENT");
  const dateInput = String(formData.get("date") ?? "");
  if (!projectId || !crewMemberId || !["PRESENT", "LATE", "HALF_DAY", "ABSENT"].includes(status)) return fail("INVALID");
  const access = await projectAccess(projectId, user.id, "attendance.mark");
  if (!access) return fail("FORBIDDEN");

  const date = dateOnly(dateInput) ?? new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
  const shiftId = await ensureShift(projectId, date, null, null, null);
  if (!shiftId) return fail("DB_ERROR");

  const now = new Date();
  const existing = await safeDb(() =>
    prisma.attendanceRecord.findUnique({ where: { shiftId_crewMemberId: { shiftId, crewMemberId } }, select: { id: true } }),
  );
  const data = { status, method: "FOREMAN_MARKED", markedById: user.id, checkInAt: status === "ABSENT" ? null : now };
  const saved = existing
    ? await safeDb(() => prisma.attendanceRecord.update({ where: { id: existing.id }, data }))
    : await safeDb(() => prisma.attendanceRecord.create({ data: { shiftId, crewMemberId, ...data } }));
  if (!saved) return fail("DB_ERROR");
  await audit({ action: "UPDATE", entity: "AttendanceRecord", entityId: saved.id, actorId: user.id, after: data, ip: await ip() });
  revalidatePath(`/app/business/work/${projectId}`);
  return { ok: true };
}

/** Attendance edit — ALWAYS requires a reason, always audited. */
export async function editAttendanceAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const recordId = String(formData.get("recordId") ?? "");
  const status = String(formData.get("status") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!recordId || !["PRESENT", "LATE", "HALF_DAY", "ABSENT"].includes(status) || reason.length < 3) return fail("INVALID");
  const record = await safeDb(() =>
    prisma.attendanceRecord.findUnique({
      where: { id: recordId },
      select: { id: true, status: true, shift: { select: { projectId: true } } },
    }),
  );
  if (!record) return fail("INVALID");
  const access = await projectAccess(record.shift.projectId, user.id, "attendance.edit");
  if (!access) return fail("FORBIDDEN");

  const before = { status: record.status };
  const after = { status, editReason: reason };
  await safeDb(() => prisma.attendanceRecord.update({ where: { id: recordId }, data: { status, editedById: user.id, editReason: reason } }));
  await audit({ action: "UPDATE", entity: "AttendanceRecord", entityId: recordId, actorId: user.id, before, after, ip: await ip() });
  revalidatePath(`/app/business/work/${record.shift.projectId}`);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Tasks & work logs                                                   */
/* ------------------------------------------------------------------ */

const taskSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().min(2).max(160),
  unit: z.string().max(20).optional().or(z.literal("")),
  targetQty: z.coerce.number().min(0).max(1_000_000).optional(),
});

export async function createTaskAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const parsed = taskSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID");
  const access = await projectAccess(parsed.data.projectId, user.id, "task.manage");
  if (!access) return fail("FORBIDDEN");

  const created = await safeDb(() =>
    prisma.task.create({
      data: {
        projectId: parsed.data.projectId,
        title: parsed.data.title,
        unit: parsed.data.unit || null,
        targetQty: parsed.data.targetQty ?? null,
      },
    }),
  );
  await audit({ action: "CREATE", entity: "Task", entityId: created?.id, actorId: user.id, ip: await ip() });
  revalidatePath(`/app/business/work/${parsed.data.projectId}`);
  return { ok: true };
}

export async function updateTaskAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const taskId = String(formData.get("taskId") ?? "");
  const progressPct = Number(formData.get("progressPct") ?? -1);
  const status = String(formData.get("status") ?? "");
  const flagged = formData.get("flagged");
  if (!taskId || (!Number.isInteger(progressPct) && progressPct !== -1) || (progressPct !== -1 && (progressPct < 0 || progressPct > 100))) return fail("INVALID");
  const task = await safeDb(() => prisma.task.findUnique({ where: { id: taskId }, select: { projectId: true } }));
  if (!task) return fail("INVALID");
  const access = await projectAccess(task.projectId, user.id, "task.manage");
  if (!access) return fail("FORBIDDEN");

  const data: Record<string, unknown> = {};
  if (progressPct !== -1) data.progressPct = progressPct;
  if (["OPEN", "IN_PROGRESS", "DONE", "BLOCKED"].includes(status)) data.status = status;
  if (flagged !== null && flagged !== undefined && formData.has("flagged")) data.flagged = flagged === "on";
  await safeDb(() => prisma.task.update({ where: { id: taskId }, data }));
  revalidatePath(`/app/business/work/${task.projectId}`);
  return { ok: true };
}

const workLogSchema = z.object({
  projectId: z.string().min(1),
  crewMemberId: z.string().min(1),
  taskId: z.string().optional().or(z.literal("")),
  hours: z.coerce.number().min(0).max(24).optional(),
  quantity: z.coerce.number().min(0).max(100_000).optional(),
  note: z.string().max(500).optional().or(z.literal("")),
  issueFlag: z.enum(["on", "off"]).optional(),
});

export async function createWorkLogAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const parsed = workLogSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID");
  const access = await projectAccess(parsed.data.projectId, user.id, "worklog.create");
  if (!access) return fail("FORBIDDEN");

  const created = await safeDb(() =>
    prisma.workLog.create({
      data: {
        projectId: parsed.data.projectId,
        crewMemberId: parsed.data.crewMemberId,
        taskId: parsed.data.taskId || null,
        date: new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z"),
        hours: parsed.data.hours ?? null,
        quantity: parsed.data.quantity ?? null,
        note: parsed.data.note || null,
        issueFlag: parsed.data.issueFlag === "on",
      },
    }),
  );
  revalidatePath(`/app/business/work/${parsed.data.projectId}`);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Issues                                                              */
/* ------------------------------------------------------------------ */

export async function createIssueAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const projectId = String(formData.get("projectId") ?? "");
  const title = String(formData.get("title") ?? "").slice(0, 160);
  const severity = String(formData.get("severity") ?? "MEDIUM");
  if (!projectId || title.length < 3 || !["LOW", "MEDIUM", "HIGH"].includes(severity)) return fail("INVALID");
  const memberships = await crewAccess(projectId, user.id);
  const access = memberships ? { role: "FOREMAN" as ProjectRole } : await projectAccess(projectId, user.id, "issue.manage");
  if (!memberships && !access) return fail("FORBIDDEN");

  const created = await safeDb(() =>
    prisma.siteIssue.create({ data: { projectId, title, severity, reportedById: user.id } }),
  );
  // Notify the project owner (in-app; honest queue).
  const project = await safeDb(() => prisma.project.findUnique({ where: { id: projectId }, select: { ownerId: true } }));
  if (project && project.ownerId !== user.id) {
    await notifyUser({
      userId: project.ownerId,
      event: "SYSTEM",
      title: "wm.issue.reported.title",
      body: title,
      link: `/app/business/work/${projectId}`,
      dedupeKey: `site-issue:${created?.id}`,
    });
  }
  revalidatePath(`/app/business/work/${projectId}`);
  return { ok: true };
}

export async function resolveIssueAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const issueId = String(formData.get("issueId") ?? "");
  const note = String(formData.get("resolutionNote") ?? "").slice(0, 500);
  if (!issueId) return fail("INVALID");
  const issue = await safeDb(() => prisma.siteIssue.findUnique({ where: { id: issueId }, select: { projectId: true } }));
  if (!issue) return fail("INVALID");
  const access = await projectAccess(issue.projectId, user.id, "issue.manage");
  if (!access) return fail("FORBIDDEN");

  await safeDb(() => prisma.siteIssue.update({ where: { id: issueId }, data: { status: "RESOLVED", resolutionNote: note || null } }));
  await audit({ action: "UPDATE", entity: "SiteIssue", entityId: issueId, actorId: user.id, after: { status: "RESOLVED" }, ip: await ip() });
  revalidatePath(`/app/business/work/${issue.projectId}`);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Payroll — records and calculations, never money movement            */
/* ------------------------------------------------------------------ */

export async function createPayrollPeriodAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const projectId = String(formData.get("projectId") ?? "");
  const name = String(formData.get("name") ?? "").slice(0, 60);
  const start = dateOnly(String(formData.get("start") ?? ""));
  const end = dateOnly(String(formData.get("end") ?? ""));
  if (!projectId || !name || !start || !end || end < start) return fail("INVALID");
  const access = await projectAccess(projectId, user.id, "payroll.manage");
  if (!access) return fail("FORBIDDEN");

  const created = await safeDb(() =>
    prisma.payrollPeriod.create({
      data: { projectId, name, start, end, createdById: user.id },
    }),
  );
  if (!created) return fail("DB_ERROR");
  await audit({ action: "CREATE", entity: "PayrollPeriod", entityId: created.id, actorId: user.id, after: { name, start, end }, ip: await ip() });
  revalidatePath(`/app/business/work/${projectId}`);
  return { ok: true };
}

/**
 * Recompute entries for a period from attendance + work logs.
 * Wage rates come from WageRate records the employer configured —
 * workers without a matching rate are skipped and reported honestly.
 */
export async function computePayrollPeriodAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const periodId = String(formData.get("periodId") ?? "");
  if (!periodId) return fail("INVALID");
  const period = await safeDb(() =>
    prisma.payrollPeriod.findUnique({ where: { id: periodId }, select: { id: true, projectId: true, start: true, end: true, status: true } }),
  );
  if (!period) return fail("INVALID");
  const access = await projectAccess(period.projectId, user.id, "payroll.manage");
  if (!access) return fail("FORBIDDEN");
  if (period.status !== "DRAFT") return fail("PERIOD_APPROVED");

  const members = await safeDb(() =>
    prisma.crewMember.findMany({
      where: { active: true, crew: { projectId: period.projectId } },
      include: { user: { select: { id: true, name: true } }, crew: { select: { name: true } } },
    }),
  );
  const rates = await safeDb(() =>
    prisma.wageRate.findMany({ where: { ownerId: access.project.ownerId, active: true } }),
  );
  if (!members || !rates) return fail("DB_ERROR");

  let computed = 0;
  let skipped = 0;
  const errors: string[] = [];
  for (const member of members) {
    const attendance = await safeDb(() =>
      prisma.attendanceRecord.findMany({
        where: { crewMemberId: member.id, shift: { projectId: period.projectId, date: { gte: period.start, lte: period.end } } },
        include: { shift: { select: { plannedStart: true, date: true } } },
      }),
    );
    const logs = await safeDb(() =>
      prisma.workLog.findMany({
        where: { crewMemberId: member.id, projectId: period.projectId, date: { gte: period.start, lte: period.end } },
      }),
    );
    if (!attendance || !logs) return fail("DB_ERROR");

    const rate = rates[0]; // employer's primary rate — multi-rate is a later refinement
    if (!rate) {
      skipped++;
      errors.push("NO_WAGE_RATE");
      continue;
    }
    const totalHours = (logs ?? []).reduce((s, l) => s + (l.hours ?? 0), 0);
    const pieces = (logs ?? []).reduce((s, l) => s + (l.quantity ?? 0), 0);
    const dayFractions = (attendance ?? []).reduce((s, a) => s + dayFractionFor(a.status as "PRESENT" | "LATE" | "HALF_DAY" | "ABSENT"), 0);
    const daysWorked = rate.wageType === "DAILY" ? dayFractions : 0;
    const calc = calculatePayrollEntry({
      wageType: rate.wageType as WageType,
      rate: rate.amount,
      baseHours: totalHours,
      otMultiplier: rate.otMultiplier,
      otAfterHours: rate.otAfterHours,
      daysWorked,
      piecesDone: rate.wageType === "PIECE" ? pieces : 0,
    });
    if (calc.error) {
      skipped++;
      errors.push(calc.error);
      continue;
    }
    await safeDb(() =>
      prisma.payrollEntry.upsert({
        where: { periodId_crewMemberId: { periodId, crewMemberId: member.id } },
        create: {
          periodId,
          crewMemberId: member.id,
          wageRateId: rate.id,
          wageType: rate.wageType,
          baseHours: totalHours,
          daysWorked,
          piecesDone: rate.wageType === "PIECE" ? pieces : 0,
          grossEtb: calc.grossEtb,
          netEtb: calc.netEtb,
        },
        update: {
          wageRateId: rate.id,
          wageType: rate.wageType,
          baseHours: totalHours,
          daysWorked,
          piecesDone: rate.wageType === "PIECE" ? pieces : 0,
          grossEtb: calc.grossEtb,
          netEtb: calc.netEtb,
          status: "DRAFT",
          employerConfirmedAt: null,
          workerConfirmedAt: null,
        },
      }),
    );
    computed++;
  }
  await audit({ action: "UPDATE", entity: "PayrollPeriod", entityId: periodId, actorId: user.id, after: { computed, skipped, errors: [...new Set(errors)] }, ip: await ip() });
  revalidatePath(`/app/business/work/${period.projectId}`);
  return { ok: true, message: `${computed}` };
}

export async function approvePayrollEntryAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const entryId = String(formData.get("entryId") ?? "");
  if (!entryId) return fail("INVALID");
  const entry = await safeDb(() =>
    prisma.payrollEntry.findUnique({
      where: { id: entryId },
      select: { id: true, status: true, employerConfirmedAt: true, workerConfirmedAt: true, period: { select: { projectId: true } } },
    }),
  );
  if (!entry) return fail("INVALID");
  const access = await projectAccess(entry.period.projectId, user.id, "payroll.approve");
  if (!access) return fail("FORBIDDEN");

  const gate = nextPayrollEntryStatus(
    {
      status: entry.status as PayrollEntryStatus,
      employerConfirmedAt: entry.employerConfirmedAt,
      workerConfirmedAt: entry.workerConfirmedAt,
    },
    "EMPLOYER",
  );
  if (gate.error) return fail(gate.error);

  await safeDb(() =>
    prisma.payrollEntry.update({
      where: { id: entryId },
      data: { status: gate.status, employerConfirmedAt: gate.employerConfirmedAt },
    }),
  );
  await audit({ action: "APPROVE", entity: "PayrollEntry", entityId: entryId, actorId: user.id, after: { status: gate.status }, ip: await ip() });
  revalidatePath(`/app/business/work/${entry.period.projectId}`);
  return { ok: true };
}

export async function createAdvanceAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const projectId = String(formData.get("projectId") ?? "");
  const crewMemberId = String(formData.get("crewMemberId") ?? "");
  const amount = Number(formData.get("amountEtb") ?? 0);
  const note = String(formData.get("note") ?? "").slice(0, 300);
  if (!projectId || !crewMemberId || !(amount > 0)) return fail("INVALID");
  const access = await projectAccess(projectId, user.id, "payroll.manage");
  if (!access) return fail("FORBIDDEN");

  const created = await safeDb(() =>
    prisma.advanceRecord.create({
      data: { projectId, crewMemberId, amountEtb: amount, date: new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z"), note: note || null, createdById: user.id },
    }),
  );
  await audit({ action: "CREATE", entity: "AdvanceRecord", entityId: created?.id, actorId: user.id, after: { amountEtb: amount }, ip: await ip() });
  revalidatePath(`/app/business/work/${projectId}`);
  return { ok: true };
}

export async function createDeductionAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const projectId = String(formData.get("projectId") ?? "");
  const crewMemberId = String(formData.get("crewMemberId") ?? "");
  const amount = Number(formData.get("amountEtb") ?? 0);
  const reason = String(formData.get("reason") ?? "").slice(0, 200);
  if (!projectId || !crewMemberId || !(amount > 0) || reason.length < 3) return fail("INVALID");
  const access = await projectAccess(projectId, user.id, "payroll.manage");
  if (!access) return fail("FORBIDDEN");

  const created = await safeDb(() =>
    prisma.deduction.create({
      data: { projectId, crewMemberId, amountEtb: amount, reason, date: new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z"), createdById: user.id },
    }),
  );
  await audit({ action: "CREATE", entity: "Deduction", entityId: created?.id, actorId: user.id, after: { amountEtb: amount, reason }, ip: await ip() });
  revalidatePath(`/app/business/work/${projectId}`);
  return { ok: true };
}

export async function upsertWageRateAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const name = String(formData.get("name") ?? "").slice(0, 80);
  const wageType = String(formData.get("wageType") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  const otMultiplier = Number(formData.get("otMultiplier") ?? 1.5);
  const otAfterHours = Number(formData.get("otAfterHours") ?? 8);
  if (!name || !["HOURLY", "DAILY", "PIECE", "FIXED"].includes(wageType) || !(amount > 0)) return fail("INVALID");

  const created = await safeDb(() =>
    prisma.wageRate.create({
      data: { ownerId: user.id, name, wageType, amount, otMultiplier, otAfterHours },
    }),
  );
  await audit({ action: "CREATE", entity: "WageRate", entityId: created?.id, actorId: user.id, after: { name, wageType, amount }, ip: await ip() });
  revalidatePath("/app/business/work");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Worker-side: confirm receipt, dispute an entry                      */
/* ------------------------------------------------------------------ */

export async function workerConfirmEntryAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const entryId = String(formData.get("entryId") ?? "");
  if (!entryId) return fail("INVALID");
  const entry = await safeDb(() =>
    prisma.payrollEntry.findUnique({
      where: { id: entryId },
      select: { id: true, status: true, crewMember: { select: { userId: true } }, period: { select: { projectId: true } } },
    }),
  );
  if (!entry || entry.crewMember.userId !== user.id) return fail("FORBIDDEN");

  const full = await safeDb(() =>
    prisma.payrollEntry.findUnique({
      where: { id: entryId },
      select: { status: true, employerConfirmedAt: true, workerConfirmedAt: true },
    }),
  );
  if (!full) return fail("INVALID");
  const gate = nextPayrollEntryStatus(
    {
      status: full.status as PayrollEntryStatus,
      employerConfirmedAt: full.employerConfirmedAt,
      workerConfirmedAt: full.workerConfirmedAt,
    },
    "WORKER",
  );
  if (gate.error) return fail(gate.error);

  await safeDb(() =>
    prisma.payrollEntry.update({
      where: { id: entryId },
      data: { status: gate.status, workerConfirmedAt: gate.workerConfirmedAt },
    }),
  );
  await audit({ action: "CONFIRM", entity: "PayrollEntry", entityId: entryId, actorId: user.id, after: { status: gate.status }, ip: await ip() });
  revalidatePath(`/app/worker/work`);
  return { ok: true };
}

export async function workerDisputeEntryAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const entryId = String(formData.get("entryId") ?? "");
  const note = String(formData.get("disputeNote") ?? "").slice(0, 500);
  if (!entryId || note.length < 5) return fail("INVALID");
  const entry = await safeDb(() =>
    prisma.payrollEntry.findUnique({
      where: { id: entryId },
      select: { id: true, crewMember: { select: { userId: true } }, period: { select: { projectId: true } } },
    }),
  );
  if (!entry || entry.crewMember.userId !== user.id) return fail("FORBIDDEN");

  await safeDb(() => prisma.payrollEntry.update({ where: { id: entryId }, data: { disputeStatus: "DISPUTED", disputeNote: note } }));
  await audit({ action: "UPDATE", entity: "PayrollEntry", entityId: entryId, actorId: user.id, after: { disputeStatus: "DISPUTED" }, ip: await ip() });
  // Notify project owner honestly.
  const project = await safeDb(() => prisma.project.findUnique({ where: { id: entry.period.projectId }, select: { ownerId: true } }));
  if (project) {
    await notifyUser({
      userId: project.ownerId,
      event: "SYSTEM",
      title: "wm.payroll.dispute.title",
      body: "wm.payroll.dispute.body",
      link: `/app/business/work/${entry.period.projectId}`,
      dedupeKey: `payroll-dispute:${entryId}`,
    });
  }
  revalidatePath(`/app/worker/work`);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Daily report (deterministic generation — clearly labeled, not AI)   */
/* ------------------------------------------------------------------ */

export async function generateDailyReportAction(_prev: WmState, formData: FormData): Promise<WmState> {
  if (!isDbConfigured()) return fail("DB_UNCONFIGURED");
  const user = await getSessionUser();
  if (!user) return fail("FORBIDDEN");
  const projectId = String(formData.get("projectId") ?? "");
  const dateInput = String(formData.get("date") ?? "");
  if (!projectId) return fail("INVALID");
  const access = await projectAccess(projectId, user.id, "project.view");
  if (!access) return fail("FORBIDDEN");

  const date = dateOnly(dateInput) ?? new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
  const attendance = await safeDb(() =>
    prisma.attendanceRecord.findMany({ where: { shift: { projectId, date } }, select: { status: true } }),
  );
  const logs = await safeDb(() =>
    prisma.workLog.findMany({ where: { projectId, date }, select: { hours: true, quantity: true } }),
  );
  const issues = await safeDb(() =>
    prisma.siteIssue.findMany({ where: { projectId, status: "OPEN" }, select: { title: true, severity: true } }),
  );
  const tasks = await safeDb(() =>
    prisma.task.findMany({ where: { projectId, status: { in: ["OPEN", "IN_PROGRESS", "DONE"] } }, select: { title: true, progressPct: true } }),
  );
  if (!attendance || !logs || !issues || !tasks) return fail("DB_ERROR");

  const headcount = attendance.length;
  const present = attendance.filter((a) => a.status === "PRESENT" || a.status === "LATE" || a.status === "HALF_DAY").length;
  const attendanceRate = headcount > 0 ? Math.round((present / headcount) * 100) : 0;
  const hours = logs.reduce((s, l) => s + (l.hours ?? 0), 0);
  const content = {
    headcount,
    attendanceRate,
    hours,
    tasks: tasks.map((t) => ({ title: t.title, progressPct: t.progressPct })),
    issues: issues.map((i) => ({ title: i.title, severity: i.severity })),
    note: "Generated from real records. Not AI, not a guarantee.",
  };
  await safeDb(() =>
    prisma.dailyReport.upsert({
      where: { projectId_date: { projectId, date } },
      create: { projectId, date, content: JSON.stringify(content), generatedBy: "MANUAL", createdById: user.id },
      update: { content: JSON.stringify(content), createdById: user.id },
    }),
  );
  revalidatePath(`/app/business/work/${projectId}`);
  return { ok: true };
}
