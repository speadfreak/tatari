"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { jobSchema, reviewSchema } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { matchWorkerToJob } from "@/lib/matching";
import { audit } from "@/lib/audit";
import { can } from "@/lib/rbac";

export type JobState = { error?: string; ok?: boolean; id?: string } | null;

export async function createJobAction(_prev: JobState, formData: FormData): Promise<JobState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user || !can(user.role, "jobs.post")) return { error: "FORBIDDEN" };

  const h = await headers();
  if (!rateLimit(`job:${user.id}:${clientIp(h)}`, 10, 3600_000).ok) return { error: "RATE_LIMITED" };

  const parsed = jobSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    categoryId: formData.get("categoryId"),
    jobType: formData.get("jobType"),
    payMin: formData.get("payMin") || undefined,
    payMax: formData.get("payMax") || undefined,
    payPeriod: formData.get("payPeriod") ?? "DAY",
    workersNeeded: formData.get("workersNeeded") || 1,
    subCity: formData.get("subCity") ?? "",
    durationDays: formData.get("durationDays") || undefined,
    requirements: formData.get("requirements") ?? undefined,
    safetyNotes: formData.get("safetyNotes") ?? undefined,
    isDailyBoard: formData.get("isDailyBoard") === "on" || formData.get("isDailyBoard") === "true",
    status: formData.get("intent") === "draft" ? "DRAFT" : "PUBLISHED",
  });
  if (!parsed.success) return { error: "INVALID" };

  const cat = await safeDb(() => prisma.category.findUnique({ where: { id: parsed.data.categoryId } }));
  if (!cat) return { error: "INVALID" };

  const org = await safeDb(() => prisma.employerOrganization.findFirst({ where: { ownerId: user.id } }));
  const job = await safeDb(() =>
    prisma.job.create({
      data: {
        ...parsed.data,
        payPeriod: parsed.data.payPeriod,
        postedById: user.id,
        orgId: org?.id,
        subCity: parsed.data.subCity || null,
      },
    }),
  );
  if (!job) return { error: "DB_ERROR" };

  await audit({
    action: "CREATE",
    entity: "Job",
    entityId: job.id,
    actorId: user.id,
    after: { title: job.title, status: job.status },
    ip: clientIp(h),
  });
  revalidatePath("/browse/jobs");
  revalidatePath("/app/business");
  return { ok: true, id: job.id };
}

export async function applyToJobAction(_prev: JobState, formData: FormData): Promise<JobState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user || !can(user.role, "jobs.apply")) return { error: "FORBIDDEN" };

  const jobId = String(formData.get("jobId") ?? "");
  if (!jobId) return { error: "INVALID" };
  const message = String(formData.get("message") ?? "").slice(0, 1000);

  const res = await safeDb(async () => {
    const job = await prisma.job.findUnique({ where: { id: jobId }, include: { category: true } });
    if (!job || job.status !== "PUBLISHED") return null;
    const profile = await prisma.workerProfile.findUnique({ where: { userId: user.id } });

    // Transparent matching: score is computed and stored with reasons
    const match = profile
      ? matchWorkerToJob(
          {
            subCity: profile.subCity,
            radiusKm: profile.radiusKm,
            experienceYears: profile.experienceYears,
            expectedDailyPay: profile.expectedDailyPay,
            availability: profile.availability,
            verificationLevel: user.verificationLevel,
          },
          { subCity: job.subCity, payMin: job.payMin, payMax: job.payMax, jobType: job.jobType, categorySlug: job.category.slug },
        )
      : { score: 0, reasons: ["Complete your profile to unlock matching"] };

    return prisma.application.upsert({
      where: { jobId_workerId: { jobId, workerId: user.id } },
      update: { status: "APPLIED", message, matchScore: match.score, matchReasons: JSON.stringify(match.reasons) },
      create: { jobId, workerId: user.id, message, matchScore: match.score, matchReasons: JSON.stringify(match.reasons) },
    });
  });
  if (!res) return { error: "UNAVAILABLE" };

  const h = await headers();
  await audit({ action: "CREATE", entity: "Application", entityId: res.id, actorId: user.id, after: { jobId }, ip: clientIp(h) });
  revalidatePath("/app/worker");
  return { ok: true, id: res.id };
}

export async function updateApplicationStatusAction(formData: FormData): Promise<void> {
  if (!isDbConfigured()) return;
  const user = await getSessionUser();
  if (!user || !can(user.role, "jobs.post")) return;
  const id = String(formData.get("applicationId") ?? "");
  const status = String(formData.get("status") ?? "");
  const allowed = ["SHORTLISTED", "INTERVIEWING", "SKILLS_TESTED", "OFFERED", "HIRED", "REJECTED"] as const;
  if (!id || !(allowed as readonly string[]).includes(status)) return;

  const app = await safeDb(async () => {
    const existing = await prisma.application.findUnique({ where: { id }, include: { job: true } });
    if (!existing || existing.job.postedById !== user.id) return null;
    const updated = await prisma.application.update({ where: { id }, data: { status: status as (typeof allowed)[number] } });
    await prisma.notification.create({
      data: {
        userId: existing.workerId,
        title: `Application update: ${existing.job.title}`,
        body: `Your application status changed to ${status.toLowerCase()}.`,
        type: "APPLICATION",
        link: "/app/worker",
      },
    });
    return updated;
  });
  if (app) {
    const h = await headers();
    await audit({ action: "UPDATE", entity: "Application", entityId: id, actorId: user.id, after: { status }, ip: clientIp(h) });
    revalidatePath("/app/business");
  }
}

export async function closeJobAction(formData: FormData): Promise<void> {
  if (!isDbConfigured()) return;
  const user = await getSessionUser();
  if (!user) return;
  const id = String(formData.get("jobId") ?? "");
  await safeDb(async () => {
    const job = await prisma.job.findUnique({ where: { id } });
    if (!job || job.postedById !== user.id) return null;
    await prisma.job.update({ where: { id }, data: { status: "CLOSED" } });
    return job;
  });
  revalidatePath("/app/business");
}

export async function reviewAction(_prev: JobState, formData: FormData): Promise<JobState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user) return { error: "FORBIDDEN" };

  const h = await headers();
  if (!rateLimit(`review:${user.id}`, 10, 3600_000).ok) return { error: "RATE_LIMITED" };

  const parsed = reviewSchema.safeParse({
    targetId: formData.get("targetId"),
    rating: formData.get("rating"),
    comment: formData.get("comment") ?? undefined,
  });
  if (!parsed.success) return { error: "INVALID" };

  // Reviews only after confirmed transactions — enforced check below.
  const legit = await safeDb(async () => {
    // either a completed booking where user was the customer, or a HIRED application where user posted the job
    const booking = await prisma.booking.findFirst({
      where: { workerId: parsed.data.targetId, customerConfirmed: true, request: { customerId: user.id, status: "COMPLETED" } },
    });
    if (booking) return booking;
    const hired = await prisma.application.findFirst({
      where: { workerId: parsed.data.targetId, status: "HIRED", job: { postedById: user.id } },
    });
    return hired;
  });
  if (!legit) return { error: "NO_TRANSACTION" };

  const review = await safeDb(() =>
    prisma.review.create({ data: { authorId: user.id, targetId: parsed.data.targetId, rating: parsed.data.rating, comment: parsed.data.comment } }),
  );
  if (!review) return { error: "DB_ERROR" };
  await audit({ action: "CREATE", entity: "Review", entityId: review.id, actorId: user.id, ip: clientIp(h) });
  return { ok: true, id: review.id };
}
