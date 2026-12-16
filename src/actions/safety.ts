"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { dbRateLimit, clientIp } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { can, type Permission } from "@/lib/rbac";
import { headers } from "next/headers";
import { projectAccess } from "@/actions/work-manager";
import { notifyUser } from "@/lib/notify-queue";

export type SafetyState = { error?: string; ok?: boolean; message?: string; id?: string } | null;

function fail(error: string): SafetyState {
  return { error };
}

/* ----------------------------- Training -------------------------------- */

export async function enrollCourseAction(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const slug = z.string().max(80).safeParse(formData.get("slug"));
  if (!slug.success) return fail("INVALID_INPUT");
  const course = await safeDb(() =>
    prisma.safetyCourse.findUnique({ where: { slug: slug.data }, select: { id: true, published: true } }),
  );
  if (!course || !course.published) return fail("COURSE_NOT_AVAILABLE");
  const enrollment = await safeDb(() =>
    prisma.safetyEnrollment.upsert({
      where: { courseId_userId: { courseId: course.id, userId: user.id } },
      create: { courseId: course.id, userId: user.id },
      update: {},
      select: { id: true },
    }),
  );
  if (!enrollment) return fail("CREATE_FAILED");
  await audit({ action: "CREATE", entity: "SafetyEnrollment", entityId: enrollment.id, actorId: user.id });
  revalidatePath("/safety");
  revalidatePath("/app/safety");
  return { ok: true, message: "Enrolled", id: enrollment.id };
}

const lessonProgressSchema = z.object({
  courseId: z.string().cuid(),
  lessonIdx: z.coerce.number().int().min(0).max(100),
  completed: z.boolean(),
});

export async function lessonProgressAction(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const parsed = lessonProgressSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  const courseId = parsed.data.courseId;
  const existing = await safeDb(() =>
    prisma.safetyEnrollment.findUnique({ where: { courseId_userId: { courseId, userId: user.id } }, select: { id: true, lastLessonIdx: true } }),
  );
  if (!existing) return fail("NOT_ENROLLED");
  const lessonCount = await safeDb(() => prisma.safetyLesson.count({ where: { courseId } }));
  const completed = parsed.data.completed && parsed.data.lessonIdx >= (lessonCount ?? 1) - 1;
  await safeDb(() =>
    prisma.safetyEnrollment.update({
      where: { id: existing.id },
      data: {
        lastLessonIdx: Math.max(existing.lastLessonIdx, parsed.data.lessonIdx),
        ...(completed ? { status: "COMPLETED", completedAt: new Date() } : {}),
      },
    }),
  );
  if (completed) {
    await audit({ action: "CONFIRM", entity: "SafetyCourseCompletion", entityId: existing.id, actorId: user.id });
  }
  revalidatePath("/app/safety");
  return { ok: true, message: completed ? "Course completed — it does not guarantee safety" : "Progress saved" };
}

/* --------------------------- Briefings (WM link) ------------------------ */

const briefingSchema = z.object({
  projectId: z.string().cuid(),
  templateKey: z.string().max(80),
  checklist: z.string().min(2), // JSON [{item, done}]
});

export async function recordBriefingAction(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const parsed = briefingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  const access = await projectAccess(parsed.data.projectId, user.id, "attendance.mark"); // foreman-level permission
  if (!access) return fail("FORBIDDEN");
  let checklist: unknown;
  try {
    checklist = z
      .array(z.object({ item: z.string().max(300), done: z.boolean() }))
      .min(1)
      .max(30)
      .parse(JSON.parse(parsed.data.checklist));
  } catch {
    return fail("INVALID_CHECKLIST");
  }
  const created = await safeDb(() =>
    prisma.safetyBriefingRecord.create({
      data: {
        projectId: parsed.data.projectId,
        checklist: JSON.stringify(checklist),
        conductedById: user.id,
      },
      select: { id: true },
    }),
  );
  if (!created) return fail("CREATE_FAILED");
  await audit({ action: "SAFETY", entity: "SafetyBriefingRecord", entityId: created.id, actorId: user.id, after: { items: (checklist as unknown[]).length } });
  revalidatePath("/app/safety");
  return { ok: true, message: "Briefing recorded", id: created.id };
}

/* ----------------------------- Incidents -------------------------------- */

const incidentSchema = z.object({
  projectId: z.string().cuid().optional().or(z.literal("")),
  siteNote: z.string().min(3).max(300),
  occurredAt: z.string().min(4),
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  category: z.enum(["FALL", "STRUCK_BY", "ELECTRICAL", "EQUIPMENT", "OTHER"]),
  description: z.string().min(10).max(2000),
  injuredNote: z.string().max(300).optional().or(z.literal("")),
  witnessesNote: z.string().max(300).optional().or(z.literal("")),
});

export async function reportIncidentAction(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const limited = await dbRateLimit(`safety:incident:${user.id}`, 10, 3600_000);
  if (!limited.ok) return fail("RATE_LIMITED");
  const parsed = incidentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  const d = parsed.data;
  const h = await headers();

  const created = await safeDb(() =>
    prisma.incidentReport.create({
      data: {
        projectId: d.projectId || null,
        siteNote: d.siteNote,
        occurredAt: new Date(d.occurredAt),
        severity: d.severity,
        category: d.category,
        description: d.description,
        injuredNote: d.injuredNote || null,
        witnessesNote: d.witnessesNote || null,
        reportedById: user.id,
      },
      select: { id: true },
    }),
  );
  if (!created) return fail("CREATE_FAILED");
  await audit({ action: "SAFETY", entity: "IncidentReport", entityId: created.id, actorId: user.id, after: { severity: d.severity, category: d.category }, ip: clientIp(h) });

  // High/Critical incidents page admins immediately via the notify queue.
  if (["HIGH", "CRITICAL"].includes(d.severity)) {
    const admins = await safeDb(() =>
      prisma.user.findMany({ where: { role: { in: ["SUPER_ADMIN", "ADMIN", "SUPPORT"] }, isActive: true }, select: { id: true }, take: 20 }),
    );
    for (const admin of admins ?? []) {
      await notifyUser({
        userId: admin.id,
        event: "UNSAFE_REPORT",
        title: `${d.severity} incident reported`,
        body: `${d.category} at "${d.siteNote}" — open the safety console to review.`,
        link: "/admin/safety",
        dedupeKey: `incident:${created.id}:${admin.id}`,
      });
    }
  }
  revalidatePath("/app/safety");
  revalidatePath("/admin/safety");
  return { ok: true, message: "Incident recorded. Tatari is not an emergency service — for emergencies call 907.", id: created.id };
}

/* ------------------------ Insurance referrals --------------------------- */

const referralSchema = z.object({
  partnerId: z.string().cuid(),
  kind: z.enum(["WORKER", "EMPLOYER"]),
  consent: z.string().min(2), // must be "yes"
  note: z.string().max(500).optional().or(z.literal("")),
});

export async function createInsuranceReferralAction(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const limited = await dbRateLimit(`safety:referral:${user.id}`, 10, 3600_000);
  if (!limited.ok) return fail("RATE_LIMITED");
  const parsed = referralSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  if (parsed.data.consent !== "yes") return fail("CONSENT_REQUIRED");

  const partner = await safeDb(() =>
    prisma.insurancePartner.findUnique({ where: { id: parsed.data.partnerId }, select: { id: true, active: true } }),
  );
  if (!partner || !partner.active) return fail("PARTNER_NOT_AVAILABLE");

  const created = await safeDb(() =>
    prisma.insuranceReferral.create({
      data: {
        partnerId: partner.id,
        userId: user.id,
        kind: parsed.data.kind,
        note: parsed.data.note || null,
        consentAt: new Date(),
      },
      select: { id: true },
    }),
  );
  if (!created) return fail("CREATE_FAILED");
  await audit({ action: "NOTIFY", entity: "InsuranceReferral", entityId: created.id, actorId: user.id, after: { partnerId: partner.id, kind: parsed.data.kind } });
  revalidatePath("/insurance");
  return { ok: true, message: "Referral sent — the partner will contact you. Tatari does not provide insurance.", id: created.id };
}

/* --------------------------------- Admin -------------------------------- */

export async function adminInsurancePartnerAction(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!can(user.role, "admin.settings" as Permission)) return fail("FORBIDDEN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const schema = z.object({
    id: z.string().cuid().optional().or(z.literal("")),
    name: z.string().min(2).max(120),
    servicesNote: z.string().min(2).max(600),
    areasNote: z.string().max(300),
    contactNote: z.string().min(2).max(300),
    agreementRef: z.string().max(120).optional().or(z.literal("")),
    active: z.string().optional(),
  });
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  const d = parsed.data;
  const data = {
    name: d.name,
    servicesNote: d.servicesNote,
    areasNote: d.areasNote,
    contactNote: d.contactNote,
    agreementRef: d.agreementRef || null,
    active: d.active === "on",
  };
  let id: string;
  if (d.id) {
    const updated = await safeDb(() => prisma.insurancePartner.update({ where: { id: d.id }, data, select: { id: true } }));
    if (!updated) return fail("UPDATE_FAILED");
    id = updated.id;
    await audit({ action: "UPDATE", entity: "InsurancePartner", entityId: id, actorId: user.id, after: data });
  } else {
    const created = await safeDb(() => prisma.insurancePartner.create({ data, select: { id: true } }));
    if (!created) return fail("CREATE_FAILED");
    id = created.id;
    await audit({ action: "CREATE", entity: "InsurancePartner", entityId: id, actorId: user.id, after: data });
  }
  revalidatePath("/admin/safety");
  revalidatePath("/insurance");
  return { ok: true, message: "Saved", id };
}

const incidentReviewSchema = z.object({
  incidentId: z.string().cuid(),
  status: z.enum(["OPEN", "UNDER_REVIEW", "RESOLVED"]),
  resolutionNote: z.string().max(1000).optional().or(z.literal("")),
});

export async function adminReviewIncidentAction(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!can(user.role, "admin.moderate" as Permission)) return fail("FORBIDDEN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const parsed = incidentReviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  const before = await safeDb(() =>
    prisma.incidentReport.findUnique({ where: { id: parsed.data.incidentId }, select: { status: true } }),
  );
  await safeDb(() =>
    prisma.incidentReport.update({
      where: { id: parsed.data.incidentId },
      data: { status: parsed.data.status, resolutionNote: parsed.data.resolutionNote || null },
    }),
  );
  await audit({
    action: "SAFETY",
    entity: "IncidentReview",
    entityId: parsed.data.incidentId,
    actorId: user.id,
    before: before ?? undefined,
    after: { status: parsed.data.status },
  });
  revalidatePath("/admin/safety");
  return { ok: true, message: "Updated" };
}

const coursePublishSchema = z.object({ slug: z.string().max(80), published: z.string() });

export async function adminToggleCourseAction(_prev: SafetyState, formData: FormData): Promise<SafetyState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!can(user.role, "admin.content" as Permission)) return fail("FORBIDDEN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const parsed = coursePublishSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  const published = parsed.data.published === "true";
  const updated = await safeDb(() =>
    prisma.safetyCourse.update({ where: { slug: parsed.data.slug }, data: { published }, select: { id: true } }).catch(() => null),
  );
  if (!updated) return fail("COURSE_NOT_FOUND");
  await audit({ action: "CONFIG", entity: "SafetyCourse", entityId: parsed.data.slug, actorId: user.id, after: { published } });
  revalidatePath("/safety");
  revalidatePath("/admin/safety");
  return { ok: true, message: published ? "Published" : "Unpublished" };
}
