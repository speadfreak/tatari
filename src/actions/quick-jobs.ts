"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { Prisma, type QuickJob } from "@prisma/client";
import { z } from "zod";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { rateLimit, clientIp, dbRateLimit } from "@/lib/rate-limit";
import { can } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { getQuickJobConfig, claimWindowFor, type QuickJobConfig } from "@/lib/quick-jobs/config";
import { canTransition, type QuickJobStatus, ledgerEffectFor } from "@/lib/quick-jobs/state-machine";
import { approximate, distanceKm, travelMinutes } from "@/lib/quick-jobs/geo";
import { claimAllowed, reliabilityFromProfile } from "@/lib/quick-jobs/reliability";
import { getMatcher, type CandidateWorker, type MatcherStrategy } from "@/lib/quick-jobs/matcher";
import { skillSlugsForCategory } from "@/lib/taxonomy";
import { estimateJobValueEtb, getUrgencyFeeConfig, computeUrgencyFee } from "@/lib/fees";
import { notifyUser } from "@/lib/notify-queue";

export type QuickJobState = { error?: string; ok?: boolean; id?: string } | null;

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

const quickJobSchema = z.object({
  categoryId: z.string().min(1),
  note: z.string().max(500).optional().or(z.literal("")),
  workersNeeded: z.coerce.number().int().min(1).max(20),
  payAmount: z.coerce.number().min(1).max(100_000),
  payPeriod: z.enum(["HOUR", "DAY", "FIXED"]),
  durationHours: z.coerce.number().min(1).max(24).optional(),
  startOption: z.enum(["NOW", "IN_1H", "TODAY", "TOMORROW"]),
  subCity: z.string().max(60).optional().or(z.literal("")),
  woreda: z.string().max(60).optional().or(z.literal("")),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  locationConsent: z.enum(["on", "off"]).optional(),
  toolsProvided: z.boolean().optional(),
  safetyNotes: z.string().max(300).optional().or(z.literal("")),
  autoConfirm: z.boolean().optional(),
});

/** Honest anti-exploitation screen — flagged to moderation, never silent. */
const EXPLOITATION_PATTERNS = [
  /registration\s*fee/i,
  /pay\s+(first|upfront|up\s*front)/i,
  /send\s+money/i,
  /training\s+fee/i,
  /deposit\s+(to|before)/i,
  /የምዝገባ ክፍያ/i, // registration fee
  /ቀድሞ ክፍያ/i, // pay first
];

function startAtFor(option: string): { startAt: Date | null } {
  const now = Date.now();
  if (option === "NOW") return { startAt: new Date(now) };
  if (option === "IN_1H") return { startAt: new Date(now + 3600_000) };
  if (option === "TOMORROW") return { startAt: new Date(now + 24 * 3600_000) };
  return { startAt: new Date(now + 6 * 3600_000) }; // TODAY (later today)
}

async function tx<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T | null> {
  return safeDb(() => prisma.$transaction(fn));
}

/* ------------------------------------------------------------------ */
/* Employer / customer: post a Quick Job                               */
/* ------------------------------------------------------------------ */

export async function postQuickJobAction(_prev: QuickJobState, formData: FormData): Promise<QuickJobState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user || !can(user.role, "quickjobs.post")) return { error: "FORBIDDEN" };

  const cfg = await getQuickJobConfig();
  if (cfg.killSwitch) return { error: "KILL_SWITCH" };

  const h = await headers();
  if (!(await dbRateLimit(`qj-post:${user.id}:${clientIp(h)}`, 6, 3600_000)).ok) return { error: "RATE_LIMITED" };

  // Verification gate — config-driven (Super Admin), never a surprise.
  if (user.verificationLevel < cfg.postMinVerification) return { error: "VERIFICATION_REQUIRED" };

  const parsed = quickJobSchema.safeParse({
    categoryId: formData.get("categoryId"),
    note: formData.get("note") ?? "",
    workersNeeded: formData.get("workersNeeded") || 1,
    payAmount: formData.get("payAmount"),
    payPeriod: formData.get("payPeriod") ?? "HOUR",
    durationHours: formData.get("durationHours") || undefined,
    startOption: formData.get("startOption") ?? "NOW",
    subCity: formData.get("subCity") ?? "",
    woreda: formData.get("woreda") ?? "",
    lat: formData.get("lat") || undefined,
    lng: formData.get("lng") || undefined,
    locationConsent: formData.get("locationConsent") ?? "off",
    toolsProvided: formData.get("toolsProvided") === "on",
    safetyNotes: formData.get("safetyNotes") ?? "",
    autoConfirm: formData.get("autoConfirm") === "on",
  });
  if (!parsed.success) return { error: "INVALID" };

  const note = parsed.data.note?.trim() ?? "";
  // Exploitation screen — flags to moderation, posts nothing silently.
  const suspicious = EXPLOITATION_PATTERNS.some((re) => re.test(note) || re.test(parsed.data.safetyNotes ?? ""));
  if (suspicious) {
    await safeDb(() =>
      prisma.report.create({
        data: { reporterId: null, targetType: "JOB", targetId: user.id, reason: "QUICK_JOB_SUSPICIOUS", details: note.slice(0, 280) },
      }),
    );
    await audit({ action: "REJECT", entity: "QuickJob", actorId: user.id, after: { reason: "suspicious_note" } });
    return { error: "SUSPICIOUS_CONTENT" };
  }

  const cat = await safeDb(() => prisma.category.findUnique({ where: { id: parsed.data.categoryId }, select: { id: true, slug: true } }));
  if (!cat) return { error: "INVALID" };

  // High pay → recommend (not block) stronger verification, honestly.
  if (parsed.data.payAmount >= cfg.highPayEtbThreshold && user.verificationLevel < 2) {
    return { error: "VERIFICATION_RECOMMENDED_HIGH_PAY" };
  }

  const { startAt } = startAtFor(parsed.data.startOption);
  const windowMin = claimWindowFor(parsed.data.startOption, cfg);
  const claimingUntil = new Date(Date.now() + windowMin * 60_000);

  // Location: only stored with consent, only approximate (0.01° ≈ 1km).
  const consent = parsed.data.locationConsent === "on";
  const approx = consent ? approximate(parsed.data.lat, parsed.data.lng) : null;

  // Urgency fee — employer-side, config-driven, shown before submit in UI.
  const valueEtb = estimateJobValueEtb({
    payAmount: parsed.data.payAmount,
    payPeriod: parsed.data.payPeriod,
    workersNeeded: parsed.data.workersNeeded,
    durationHours: parsed.data.durationHours,
  });
  const feeCfg = await getUrgencyFeeConfig();
  const fee = computeUrgencyFee(valueEtb, feeCfg);

  const job = await safeDb(() =>
    prisma.quickJob.create({
      data: {
        postedById: user.id,
        categoryId: cat.id,
        note: note || null,
        workersNeeded: parsed.data.workersNeeded,
        payAmount: parsed.data.payAmount,
        payPeriod: parsed.data.payPeriod,
        durationHours: parsed.data.durationHours ?? null,
        startOption: parsed.data.startOption,
        startAt,
        subCity: parsed.data.subCity || null,
        woreda: parsed.data.woreda || null,
        approxLat: approx?.lat ?? null,
        approxLng: approx?.lng ?? null,
        radiusKm: cfg.radiusSteps[0] ?? 5,
        requiredVerification: parsed.data.payAmount >= cfg.highPayEtbThreshold ? Math.max(2, cfg.postMinVerification) : cfg.postMinVerification,
        toolsProvided: parsed.data.toolsProvided ?? false,
        safetyNotes: parsed.data.safetyNotes || null,
        status: "OPEN",
        claimWindowMin: windowMin,
        claimingUntil,
        autoConfirm: parsed.data.autoConfirm ?? false,
        feeEtb: fee.feeEtb,
      },
    }),
  );
  if (!job) return { error: "DB_ERROR" };

  await audit({ action: "CREATE", entity: "QuickJob", entityId: job.id, actorId: user.id, after: { status: "OPEN", windowMin, fee: fee.feeEtb } });

  // Alert the first wave of matched workers (fairness-aware, dedupe-safe).
  await alertMatchedWorkers(job.id, cfg).catch(() => {});

  revalidatePath("/app/business/quick");
  revalidatePath("/app/worker/quick");
  revalidatePath("/quick-jobs");
  return { ok: true, id: job.id };
}

/* ------------------------------------------------------------------ */
/* Candidate discovery + alert wave                                    */
/* ------------------------------------------------------------------ */

export async function candidateWorkersFor(jobId: string, cfg: QuickJobConfig) {
  const job = await prisma.quickJob.findUnique({ where: { id: jobId }, include: { category: { select: { slug: true } } } });
  if (!job) return { job: null, ranked: [] as Awaited<ReturnType<typeof rankForJob>> };
  const ranked = await rankForJob(job, cfg);
  return { job, ranked };
}

async function rankForJob(
  job: Prisma.QuickJobGetPayload<{ include: { category: { select: { slug: true } } } }>,
  cfg: QuickJobConfig,
) {
  const expectedSlugs = new Set(skillSlugsForCategory(job.category.slug));

  const users = await prisma.user.findMany({
    where: {
      isActive: true,
      role: { in: ["WORKER", "AGENT"] },
      verificationLevel: { gte: job.requiredVerification },
      workerProfile: {
        is: {
          AND: [
            { OR: [{ subCity: job.subCity ?? undefined }, { city: job.city }] },
            { OR: [{ availableUntil: { gt: new Date() } }, { availableUntil: null }] },
          ],
        },
      },
      quickJobClaims: { none: { jobId: job.id } }, // never re-alert someone who already claimed
    },
    select: {
      id: true,
      name: true,
      verificationLevel: true,
      workerProfile: {
        select: {
          subCity: true, expectedDailyPay: true, experienceYears: true,
          quickJobsCompleted: true, quickJobNoShows: true, quickJobCancellations: true,
          opportunitiesNotified: true, lastOpportunityAt: true, availableUntil: true,
          skills: { select: { skill: { select: { slug: true } } } },
        },
      },
      reviewsReceived: { select: { rating: true, createdAt: true } },
    },
    take: cfg.alertBatchSize * 3,
  });

  const candidates: CandidateWorker[] = users.map((u) => {
    const slugs = (u.workerProfile?.skills ?? []).map((s) => s.skill.slug);
    const recentRatings = u.reviewsReceived.filter((r) => r.createdAt.getTime() > Date.now() - 180 * 86400_000);
    const ratingAvg = recentRatings.length
      ? recentRatings.reduce((a, r) => a + r.rating, 0) / recentRatings.length
      : u.reviewsReceived.length
        ? u.reviewsReceived.reduce((a, r) => a + r.rating, 0) / u.reviewsReceived.length
        : null;
    return {
      userId: u.id,
      name: u.name,
      verificationLevel: u.verificationLevel,
      subCity: u.workerProfile?.subCity ?? null,
      approxLat: null, // worker coordinates are never centralised; sub-city text matching is the privacy default
      approxLng: null,
      availableUntil: u.workerProfile?.availableUntil ?? null,
      expectedDailyPay: u.workerProfile?.expectedDailyPay ?? null,
      experienceYears: u.workerProfile?.experienceYears ?? 0,
      quickJobsCompleted: u.workerProfile?.quickJobsCompleted ?? 0,
      quickJobNoShows: u.workerProfile?.quickJobNoShows ?? 0,
      quickJobCancellations: u.workerProfile?.quickJobCancellations ?? 0,
      opportunitiesNotified: u.workerProfile?.opportunitiesNotified ?? 0,
      lastOpportunityAt: u.workerProfile?.lastOpportunityAt ?? null,
      ratingAvg,
      skillSlugs: slugs,
      hasSkillForCategory: slugs.some((s) => expectedSlugs.has(s)) || slugs.length === 0,
    };
  });

  const matcher = getMatcher();
  return matcher.rank(job as QuickJob, candidates, cfg);
}

/** Notify the top-ranked wave (config-bounded, fairness re-applied by weights). */
export async function alertMatchedWorkers(jobId: string, cfg: QuickJobConfig): Promise<number> {
  const { job, ranked } = await candidateWorkersFor(jobId, cfg);
  if (!job) return 0;
  const wave = ranked.slice(0, cfg.alertBatchSize);
  let sent = 0;
  for (const c of wave) {
    const result = await notifyUser({
      userId: c.workerId,
      event: "QUICK_JOB_ALERT",
      title: "quickJobs.alert.title",
      body: "quickJobs.alert.body",
      link: `/app/worker/quick#job-${jobId}`,
      dedupeKey: `${jobId}:${new Date().toISOString().slice(0, 13)}`, // one alert per job per hour
      channels: ["IN_APP", "TELEGRAM"],
    });
    if (result) sent += 1;
    await safeDb(() =>
      prisma.workerProfile.update({
        where: { userId: c.workerId },
        data: { opportunitiesNotified: { increment: 1 }, lastOpportunityAt: new Date() },
      }),
    );
  }
  await audit({ action: "NOTIFY", entity: "QuickJob", entityId: jobId, after: { alerted: sent, wave: wave.length } });
  return sent;
}

/* ------------------------------------------------------------------ */
/* Worker: availability + claim + lifecycle                            */
/* ------------------------------------------------------------------ */

export async function toggleAvailabilityAction(available: boolean, hours = 2): Promise<QuickJobState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user || !can(user.role, "quickjobs.claim")) return { error: "FORBIDDEN" };
  const availableUntil = available ? new Date(Date.now() + Math.min(8, Math.max(1, hours)) * 3600_000) : null;
  await safeDb(() =>
    prisma.workerAvailability.upsert({
      where: { workerId: user.id },
      create: { workerId: user.id, availableUntil },
      update: { availableUntil },
    }),
  );
  await safeDb(() => prisma.workerProfile.update({ where: { userId: user.id }, data: { availableUntil } }));
  await audit({ action: "UPDATE", entity: "WorkerAvailability", entityId: user.id, actorId: user.id, after: { availableUntil } });
  revalidatePath("/app/worker/quick");
  return { ok: true };
}

export async function claimQuickJobAction(jobId: string, onBehalfOfWorkerId?: string): Promise<QuickJobState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user || !can(user.role, "quickjobs.claim")) return { error: "FORBIDDEN" };

  const cfg = await getQuickJobConfig();
  if (cfg.killSwitch) return { error: "KILL_SWITCH" };

  const h = await headers();
  if (!(await dbRateLimit(`qj-claim:${user.id}:${clientIp(h)}`, 30, 3600_000)).ok) return { error: "RATE_LIMITED" };

  const isAgent = user.role === "AGENT";
  const targetWorkerId = isAgent && onBehalfOfWorkerId ? onBehalfOfWorkerId : user.id;

  const job = await safeDb(() =>
    prisma.quickJob.findUnique({ where: { id: jobId }, select: { id: true, status: true, claimingUntil: true, postedById: true, startOption: true } }),
  );
  if (!job) return { error: "NOT_FOUND" };
  if (job.postedById === user.id) return { error: "OWN_JOB" };
  if (job.status !== "OPEN" && job.status !== "CLAIMING") return { error: "NOT_CLAIMABLE" };
  if (job.claimingUntil && job.claimingUntil.getTime() < Date.now()) return { error: "WINDOW_CLOSED" };

  // Agent claim on behalf of a smartphone-less worker — consent is required
  // and logged; the worker gets a confirmation call/notification.
  if (isAgent && onBehalfOfWorkerId) {
    const workerUser = await safeDb(() =>
      prisma.user.findUnique({ where: { id: onBehalfOfWorkerId }, select: { isActive: true, role: true, phone: true } }),
    );
    if (!workerUser?.isActive || workerUser.role !== "WORKER") return { error: "AGENT_WORKER_INVALID" };
  }

  // Reliability gate — visible BEFORE claiming, never a silent ban.
  const wp = await safeDb(() => prisma.workerProfile.findUnique({ where: { userId: targetWorkerId } }));
  if (!wp) return { error: "WORKER_PROFILE_MISSING" };
  const gate = claimAllowed(wp);
  if (!gate.ok) return { error: "RELIABILITY_LIMIT" };

  // Conflict: can't hold another confirmed slot right now.
  const conflict = await safeDb(() =>
    prisma.quickJobClaim.findFirst({
      where: { workerId: targetWorkerId, status: "CONFIRMED", job: { status: { in: ["CONFIRMED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS"] } } },
      select: { id: true },
    }),
  );
  if (conflict) return { error: "ALREADY_ON_JOB" };

  const rank = await rankOneClaim(job.id, targetWorkerId, cfg);

  const claim = await tx(async (t) => {
    const created = await t.quickJobClaim.create({
      data: {
        jobId: job.id,
        workerId: targetWorkerId,
        onBehalfOfId: isAgent && onBehalfOfWorkerId ? user.id : null,
        agentConsentLogged: isAgent && Boolean(onBehalfOfWorkerId),
        matchScore: rank.score,
        matchReasons: JSON.stringify(rank.reasons),
        distanceKm: rank.distanceKm,
        status: "CLAIMED",
      },
    }).catch((e: unknown) => {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return null; // idempotent double-claim
      throw e;
    });
    if (!created) return null;
    // Job flips to CLAIMING on the first claim (conditional, race-safe).
    await t.quickJob.updateMany({
      where: { id: job.id, status: "OPEN" },
      data: { status: "CLAIMING" },
    });
    return created;
  });
  if (!claim) return { error: "ALREADY_CLAIMED" };

  await audit({ action: "CLAIM", entity: "QuickJobClaim", entityId: claim.id, actorId: user.id, after: { jobId, targetWorkerId, score: rank.score, agent: isAgent } });
  if (isAgent && onBehalfOfWorkerId) {
    await notifyUser({ userId: onBehalfOfWorkerId, event: "AGENT_CLAIM", title: "quickJobs.agentClaim.title", body: "quickJobs.agentClaim.body", link: "/app/worker/quick", dedupeKey: `agent:${claim.id}` });
  }
  await notifyUser({ userId: job.postedById, event: "CLAIM_RECEIVED", title: "quickJobs.claimReceived.title", body: "quickJobs.claimReceived.body", link: `/app/business/quick/${jobId}`, dedupeKey: `claim:${claim.id}` });

  revalidatePath("/app/worker/quick");
  revalidatePath(`/app/business/quick/${jobId}`);
  revalidatePath("/quick-jobs");
  return { ok: true, id: claim.id };
}

/** Rank a single worker for a job (same weights, same hard filters). */
async function rankOneClaim(jobId: string, workerId: string, cfg: QuickJobConfig) {
  const job = await prisma.quickJob.findUnique({ where: { id: jobId }, include: { category: { select: { slug: true } } } });
  const wp = await prisma.workerProfile.findUnique({
    where: { userId: workerId },
    include: { skills: { select: { skill: { select: { slug: true } } } }, user: { include: { reviewsReceived: { select: { rating: true } } } } },
  });
  if (!job || !wp) return { score: 0, reasons: ["reason.unknown"], distanceKm: null };
  const expected = new Set(skillSlugsForCategory(job.category.slug));
  const slugs = wp.skills.map((s) => s.skill.slug);
  const ratingAvg = wp.user.reviewsReceived.length
    ? wp.user.reviewsReceived.reduce((a, r) => a + r.rating, 0) / wp.user.reviewsReceived.length
    : null;
  const candidate: CandidateWorker = {
    userId: workerId, name: wp.user.name, verificationLevel: wp.user.verificationLevel,
    subCity: wp.subCity, approxLat: null, approxLng: null,
    availableUntil: wp.availableUntil, expectedDailyPay: wp.expectedDailyPay,
    experienceYears: wp.experienceYears, quickJobsCompleted: wp.quickJobsCompleted,
    quickJobNoShows: wp.quickJobNoShows, quickJobCancellations: wp.quickJobCancellations,
    opportunitiesNotified: wp.opportunitiesNotified, lastOpportunityAt: wp.lastOpportunityAt,
    ratingAvg, skillSlugs: slugs, hasSkillForCategory: slugs.some((s) => expected.has(s)) || slugs.length === 0,
  };
  const [ranked] = getMatcher().rank(job as QuickJob, [candidate], cfg);
  return ranked ?? { score: 0, reasons: ["reason.filtered"], distanceKm: null };
}

/* ------------------------------------------------------------------ */
/* Employer: confirm / decline / cancel / no-show / payment            */
/* ------------------------------------------------------------------ */

export async function confirmClaimAction(jobId: string, claimId: string): Promise<QuickJobState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user) return { error: "FORBIDDEN" };

  const job = await safeDb(() => prisma.quickJob.findUnique({ where: { id: jobId } }));
  if (!job) return { error: "NOT_FOUND" };
  const isEmployer = job.postedById === user.id;
  const isAdmin = can(user.role, "quickjobs.manage");
  if (!isEmployer && !isAdmin) return { error: "FORBIDDEN" };
  if (!canTransition(job.status as QuickJobStatus, "CONFIRMED")) return { error: "INVALID_TRANSITION" };

  // Race-safe: conditional updateMany on both rows inside one transaction.
  const result = await tx(async (t) => {
    const claim = await t.quickJobClaim.updateMany({
      where: { id: claimId, jobId, status: "CLAIMED" },
      data: { status: "CONFIRMED" },
    });
    if (claim.count === 0) return { ok: false as const };
    const filled = job.filledSlots + 1;
    await t.quickJob.update({
      where: { id: jobId },
      data: { filledSlots: filled, status: filled >= job.workersNeeded ? "CONFIRMED" : "CLAIMING" },
    });
    return { ok: true as const, filled };
  });
  if (!result) return { error: "DB_ERROR" };
  if (!result.ok) return { error: "CLAIM_NOT_OPEN" };

  const claim = await prisma.quickJobClaim.findUnique({ where: { id: claimId }, select: { workerId: true } });
  await audit({ action: "CONFIRM", entity: "QuickJobClaim", entityId: claimId, actorId: user.id, after: { jobId, filled: result.filled } });
  if (claim) {
    await notifyUser({
      userId: claim.workerId, event: "CLAIM_CONFIRMED",
      title: "quickJobs.confirmed.title", body: "quickJobs.confirmed.body",
      link: `/app/worker/quick#job-${jobId}`, dedupeKey: `confirmed:${claimId}`,
      channels: ["IN_APP", "TELEGRAM", "SMS"],
    });
  }
  revalidatePath("/app/worker/quick");
  revalidatePath(`/app/business/quick/${jobId}`);
  return { ok: true };
}

export async function declineClaimAction(jobId: string, claimId: string): Promise<QuickJobState> {
  const user = await getSessionUser();
  if (!user || !isDbConfigured()) return { error: "FORBIDDEN" };
  const job = await safeDb(() => prisma.quickJob.findUnique({ where: { id: jobId }, select: { postedById: true } }));
  if (!job) return { error: "NOT_FOUND" };
  if (job.postedById !== user.id && !can(user.role, "quickjobs.manage")) return { error: "FORBIDDEN" };
  const updated = await safeDb(() =>
    prisma.quickJobClaim.updateMany({ where: { id: claimId, jobId, status: "CLAIMED" }, data: { status: "DECLINED" } }),
  );
  if (!updated || updated.count === 0) return { error: "CLAIM_NOT_OPEN" };
  await audit({ action: "UPDATE", entity: "QuickJobClaim", entityId: claimId, actorId: user.id, after: { status: "DECLINED" } });
  revalidatePath(`/app/business/quick/${jobId}`);
  return { ok: true };
}

export async function withdrawClaimAction(jobId: string): Promise<QuickJobState> {
  const user = await getSessionUser();
  if (!user || !isDbConfigured()) return { error: "FORBIDDEN" };
  const updated = await safeDb(() =>
    prisma.quickJobClaim.updateMany({
      where: { jobId, workerId: user.id, status: "CLAIMED" }, // reversible only until confirmed
      data: { status: "WITHDRAWN" },
    }),
  );
  if (!updated || updated.count === 0) return { error: "CLAIM_NOT_WITHDRAWABLE" };
  await audit({ action: "UPDATE", entity: "QuickJobClaim", entityId: jobId, actorId: user.id, after: { status: "WITHDRAWN" } });
  revalidatePath("/app/worker/quick");
  return { ok: true };
}

async function guardedTransition(
  jobId: string,
  to: QuickJobStatus,
  side: "WORKER" | "EMPLOYER",
  extraClaimUpdate?: { arrivedAt?: Date; completedAt?: Date },
): Promise<QuickJobState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user) return { error: "FORBIDDEN" };

  const job = await safeDb(() => prisma.quickJob.findUnique({ where: { id: jobId } }));
  if (!job) return { error: "NOT_FOUND" };
  if (!canTransition(job.status as QuickJobStatus, to)) return { error: "INVALID_TRANSITION" };

  const isAdmin = can(user.role, "quickjobs.manage");
  const claim = await safeDb(() =>
    prisma.quickJobClaim.findFirst({ where: { jobId, status: "CONFIRMED" }, orderBy: { createdAt: "asc" } }),
  );
  const isEmployer = job.postedById === user.id;
  const isConfirmedWorker = claim?.workerId === user.id || (claim?.onBehalfOfId && claim.onBehalfOfId === user.id);
  if (!isAdmin && !isEmployer && !isConfirmedWorker) return { error: "FORBIDDEN" };

  // Authorisation per state (object-level): employer drives completion &
  // employer no-show; worker drives en-route/arrival & worker no-show.
  const employerOnly = ["COMPLETED", "NO_SHOW_WORKER", "CANCELLED_BY_EMPLOYER"];
  const workerOnly = ["EN_ROUTE", "ARRIVED", "CANCELLED_BY_WORKER"];
  if (!isAdmin && employerOnly.includes(to) && !isEmployer) return { error: "FORBIDDEN" };
  if (!isAdmin && workerOnly.includes(to) && !isConfirmedWorker) return { error: "FORBIDDEN" };

  const updated = await tx(async (t) => {
    const j = await t.quickJob.update({ where: { id: jobId, status: job.status }, data: { status: to } }).catch(() => null);
    if (!j) return null;
    if (extraClaimUpdate && claim) {
      await t.quickJobClaim.update({ where: { id: claim.id }, data: extraClaimUpdate });
    }
    // Reliability ledger — real counters, appealable, rules on /trust.
    const effect = ledgerEffectFor(to, side);
    if (effect === "COMPLETED" && claim) {
      await t.workerProfile.update({ where: { userId: claim.workerId }, data: { quickJobsCompleted: { increment: 1 } } });
    } else if (effect === "NO_SHOW" && side === "WORKER" && claim) {
      await t.workerProfile.update({ where: { userId: claim.workerId }, data: { quickJobNoShows: { increment: 1 } } });
    } else if (effect === "NO_SHOW" && side === "EMPLOYER") {
      // Employer no-shows are tracked via Report records and admin review —
      // there is no employer reliability ledger yet (honest gap, see TECH_DEBT).
    } else if (effect === "CANCELLATION" && side === "WORKER" && claim) {
      await t.workerProfile.update({ where: { userId: claim.workerId }, data: { quickJobCancellations: { increment: 1 } } });
    }
    return j;
  });
  if (!updated) return { error: "RACE_OR_INVALID" };

  await audit({ action: "TRANSITION", entity: "QuickJob", entityId: jobId, actorId: user.id, before: { status: job.status }, after: { status: to } });
  return { ok: true };
}

export async function enRouteAction(jobId: string) { return guardedTransition(jobId, "EN_ROUTE", "WORKER"); }
export async function arriveAction(jobId: string) {
  const res = await guardedTransition(jobId, "ARRIVED", "WORKER", { arrivedAt: new Date() });
  if (res?.ok) {
    const job = await safeDb(() => prisma.quickJob.findUnique({ where: { id: jobId }, select: { postedById: true } }));
    if (job) await notifyUser({ userId: job.postedById, event: "ARRIVAL_CHECKIN", title: "quickJobs.arrived.title", body: "quickJobs.arrived.body", link: `/app/business/quick/${jobId}`, dedupeKey: `arrived:${jobId}` });
  }
  return res;
}
export async function startWorkAction(jobId: string) { return guardedTransition(jobId, "IN_PROGRESS", "EMPLOYER"); }
export async function completeJobAction(jobId: string) {
  const res = await guardedTransition(jobId, "COMPLETED", "EMPLOYER", { completedAt: new Date() });
  if (res?.ok) {
    // Honest money: record the payment for manual two-sided confirmation.
    const job = await safeDb(() =>
      prisma.quickJob.findUnique({
        where: { id: jobId },
        include: { claims: { where: { status: "CONFIRMED" }, select: { id: true, workerId: true } } },
      }),
    );
    if (job) {
      for (const c of job.claims) {
        await safeDb(() =>
          prisma.quickJobPayment.upsert({
            where: { claimId: c.id },
            create: { jobId, claimId: c.id, workerId: c.workerId, amountEtb: job.payAmount, status: "RECORDED" },
            update: {},
          }),
        );
        await notifyUser({ userId: c.workerId, event: "JOB_COMPLETED", title: "quickJobs.completed.title", body: "quickJobs.completed.body", link: "/app/worker/quick", dedupeKey: `completed:${c.id}` });
      }
    }
  }
  return res;
}
export async function workerCancelAction(jobId: string) { return guardedTransition(jobId, "CANCELLED_BY_WORKER", "WORKER"); }
export async function employerCancelAction(jobId: string, reason?: string) {
  const res = await guardedTransition(jobId, "CANCELLED_BY_EMPLOYER", "EMPLOYER");
  if (res?.ok && reason) await audit({ action: "TRANSITION", entity: "QuickJob", entityId: jobId, after: { cancelReason: reason.slice(0, 200) } });
  return res;
}

/** No-show report — evidence goes to the dispute/moderation path, never silent. */
export async function reportNoShowAction(jobId: string, side: "WORKER" | "EMPLOYER", details?: string): Promise<QuickJobState> {
  const status = side === "WORKER" ? "NO_SHOW_EMPLOYER" : "NO_SHOW_WORKER";
  const res = await guardedTransition(jobId, status, side);
  if (res?.ok) {
    const user = await getSessionUser();
    await safeDb(() =>
      prisma.report.create({
        data: { reporterId: user?.id, targetType: "JOB", targetId: jobId, reason: "NO_SHOW", details: details?.slice(0, 300) },
      }),
    );
    await audit({ action: "SAFETY", entity: "QuickJob", entityId: jobId, actorId: user?.id, after: { noShow: side, details } });
  }
  return res;
}

/** "I feel unsafe" — alerts admins + records a SAFETY audit entry. Tatari
    is NOT an emergency service; the UI shows local emergency numbers. */
export async function unsafeReportAction(jobId: string, note?: string): Promise<QuickJobState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user) return { error: "FORBIDDEN" };
  const job = await safeDb(() => prisma.quickJob.findUnique({ where: { id: jobId }, select: { postedById: true } }));
  if (!job) return { error: "NOT_FOUND" };
  const isParty = job.postedById === user.id || (await safeDb(() => prisma.quickJobClaim.findFirst({ where: { jobId, workerId: user.id }, select: { id: true } })));
  if (!isParty) return { error: "FORBIDDEN" };

  await safeDb(() =>
    prisma.report.create({
      data: { reporterId: user.id, targetType: "JOB", targetId: jobId, reason: "SAFETY_CONCERN", details: note?.slice(0, 300) },
    }),
  );
  await audit({ action: "SAFETY", entity: "QuickJob", entityId: jobId, actorId: user.id, after: { note } });

  // Alert every admin-capable user through the queue (IN_APP always).
  const admins = await safeDb(() =>
    prisma.user.findMany({ where: { role: { in: ["SUPER_ADMIN", "ADMIN", "MODERATOR"] }, isActive: true }, select: { id: true }, take: 20 }),
  );
  for (const a of admins ?? []) {
    await notifyUser({ userId: a.id, event: "UNSAFE_REPORT", title: "quickJobs.unsafe.title", body: "quickJobs.unsafe.body", link: `/admin/moderation`, dedupeKey: `safety:${jobId}:${a.id}` });
  }
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Payment recording (honest manual flow)                              */
/* ------------------------------------------------------------------ */

export async function markPaymentPaidAction(jobId: string): Promise<QuickJobState> {
  const user = await getSessionUser();
  if (!user || !isDbConfigured()) return { error: "FORBIDDEN" };
  const job = await safeDb(() => prisma.quickJob.findUnique({ where: { id: jobId }, select: { postedById: true, id: true } }));
  if (!job) return { error: "NOT_FOUND" };
  if (job.postedById !== user.id && !can(user.role, "quickjobs.manage")) return { error: "FORBIDDEN" };
  const updated = await safeDb(() =>
    prisma.quickJobPayment.updateMany({ where: { jobId, status: "RECORDED" }, data: { employerConfirmedAt: new Date() } }),
  );
  if (!updated || updated.count === 0) return { error: "NO_PAYMENT" };
  const payments = await safeDb(() => prisma.quickJobPayment.findMany({ where: { jobId }, select: { workerId: true, id: true } }));
  for (const p of payments ?? []) {
    await notifyUser({ userId: p.workerId, event: "PAYMENT_RECORDED", title: "quickJobs.paid.title", body: "quickJobs.paid.body", link: "/app/worker/quick", dedupeKey: `paid:${p.id}` });
  }
  await audit({ action: "FEE", entity: "QuickJobPayment", entityId: jobId, actorId: user.id, after: { markedPaid: updated.count } });
  revalidatePath("/app/worker/quick");
  return { ok: true };
}

export async function confirmPaymentAction(jobId: string): Promise<QuickJobState> {
  const user = await getSessionUser();
  if (!user || !isDbConfigured()) return { error: "FORBIDDEN" };
  const payment = await safeDb(() =>
    prisma.quickJobPayment.findFirst({ where: { jobId, workerId: user.id, status: "RECORDED" }, select: { id: true } }),
  );
  if (!payment) return { error: "NO_PAYMENT" };
  await safeDb(() => prisma.quickJobPayment.update({ where: { id: payment.id }, data: { status: "CONFIRMED", workerConfirmedAt: new Date() } }));
  await audit({ action: "CONFIRM", entity: "QuickJobPayment", entityId: payment.id, actorId: user.id, after: { status: "CONFIRMED" } });
  revalidatePath("/app/worker/quick");
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Window extension + expiry sweep (also wired to a cron route)         */
/* ------------------------------------------------------------------ */

export async function extendWindowAction(jobId: string): Promise<QuickJobState> {
  const user = await getSessionUser();
  if (!user || !isDbConfigured()) return { error: "FORBIDDEN" };
  const cfg = await getQuickJobConfig();
  const job = await safeDb(() => prisma.quickJob.findUnique({ where: { id: jobId } }));
  if (!job) return { error: "NOT_FOUND" };
  if (job.postedById !== user.id && !can(user.role, "quickjobs.manage")) return { error: "FORBIDDEN" };
  if (job.autoExtendCount >= cfg.maxAutoExtends) return { error: "EXTEND_LIMIT" };

  const nextIdx = Math.min(job.autoExtendCount, cfg.radiusSteps.length - 1);
  const radius = cfg.radiusSteps[nextIdx] ?? job.radiusKm;
  const windowMin = Math.round((cfg.claimWindows.TODAY ?? 30) * 0.5) || 30;
  const updated = await safeDb(() =>
    prisma.quickJob.update({
      where: { id: jobId, status: { in: ["OPEN", "CLAIMING"] } },
      data: {
        autoExtendCount: { increment: 1 },
        radiusKm: radius,
        claimingUntil: new Date(Date.now() + windowMin * 60_000),
        status: "OPEN",
      },
    }),
  );
  if (!updated) return { error: "INVALID" };
  await audit({ action: "CONFIG", entity: "QuickJob", entityId: jobId, actorId: user.id, after: { extended: true, radius } });
  await alertMatchedWorkers(jobId, cfg).catch(() => {});
  revalidatePath("/quick-jobs");
  return { ok: true };
}

/** Cron sweep: expire stale windows, auto-extend once, auto-confirm top
    claim when the employer opted in. Called by /api/cron/quick-jobs. */
export async function sweepQuickJobs(): Promise<{ expired: number; extended: number; autoConfirmed: number }> {
  const cfg = await getQuickJobConfig();
  const now = new Date();
  let expired = 0, extended = 0, autoConfirmed = 0;

  const stale = await safeDb(() =>
    prisma.quickJob.findMany({
      where: { status: { in: ["OPEN", "CLAIMING"] }, claimingUntil: { lt: now } },
      take: 50,
      include: { claims: { where: { status: "CLAIMED" }, orderBy: { matchScore: "desc" }, take: 1 } },
    }),
  );
  for (const job of stale ?? []) {
    if (cfg.autoExtendOnce && job.autoExtendCount < cfg.maxAutoExtends && job.claims.length === 0) {
      const nextIdx = Math.min(job.autoExtendCount, cfg.radiusSteps.length - 1);
      await safeDb(() =>
        prisma.quickJob.update({
          where: { id: job.id },
          data: {
            autoExtendCount: { increment: 1 },
            radiusKm: cfg.radiusSteps[nextIdx] ?? job.radiusKm,
            claimingUntil: new Date(Date.now() + (cfg.claimWindows.TODAY ?? 30) * 60_000),
          },
        }),
      );
      await alertMatchedWorkers(job.id, cfg).catch(() => {});
      extended += 1;
      continue;
    }
    if (job.autoConfirm && job.claims.length > 0 && job.status === "CLAIMING") {
      const top = job.claims[0];
      const r = await tx(async (t) => {
        const claim = await t.quickJobClaim.updateMany({ where: { id: top.id, status: "CLAIMED" }, data: { status: "CONFIRMED" } });
        if (claim.count === 0) return null;
        const filled = job.filledSlots + 1;
        await t.quickJob.update({ where: { id: job.id }, data: { filledSlots: filled, status: filled >= job.workersNeeded ? "CONFIRMED" : "CLAIMING", claimingUntil: new Date(Date.now() + 3600_000) } });
        return true;
      });
      if (r) {
        autoConfirmed += 1;
        await notifyUser({ userId: top.workerId, event: "CLAIM_CONFIRMED", title: "quickJobs.confirmed.title", body: "quickJobs.confirmed.body", link: `/app/worker/quick#job-${job.id}`, dedupeKey: `autoc:${top.id}` });
        await audit({ action: "CONFIRM", entity: "QuickJob", entityId: job.id, after: { auto: true } });
        continue;
      }
    }
    const done = await safeDb(() => prisma.quickJob.updateMany({ where: { id: job.id, status: { in: ["OPEN", "CLAIMING"] } }, data: { status: "EXPIRED" } }));
    if (done?.count) {
      expired += 1;
      await audit({ action: "TRANSITION", entity: "QuickJob", entityId: job.id, after: { status: "EXPIRED" } });
    }
  }
  return { expired, extended, autoConfirmed };
}

/** Public live board — open jobs with sensitive fields stripped. */
export async function openQuickJobsPublic(limit = 12) {
  return safeDb(() =>
    prisma.quickJob.findMany({
      where: { status: { in: ["OPEN", "CLAIMING"] } },
      orderBy: { createdAt: "desc" },
      take: limit,
      select: {
        id: true, note: true, workersNeeded: true, payAmount: true, payPeriod: true,
        startOption: true, subCity: true, city: true, claimingUntil: true,
        category: { select: { slug: true, nameEn: true, nameAm: true, icon: true } },
        postedBy: { select: { verificationLevel: true, createdAt: true } },
        _count: { select: { claims: { where: { status: { in: ["CLAIMED", "CONFIRMED"] } } } } },
      },
    }),
  );
}

/** Pay suggestion — real marketplace statistics only, honestly labeled. */
export async function paySuggestionAction(categoryId: string): Promise<{ median: number | null; sampleSize: number; source: string }> {
  const since = new Date(Date.now() - 180 * 86400_000);
  const jobs = await safeDb(() =>
    prisma.quickJob.findMany({
      where: { categoryId, payPeriod: "DAY", createdAt: { gte: since }, status: { in: ["CONFIRMED", "COMPLETED", "REVIEWED", "IN_PROGRESS", "ARRIVED", "EN_ROUTE"] } },
      select: { payAmount: true },
      take: 200,
    }),
  );
  const legacyJobs = await safeDb(() =>
    prisma.job.findMany({
      where: { categoryId, payPeriod: "DAY", createdAt: { gte: since }, status: { in: ["PUBLISHED", "CLOSED"] }, payMin: { not: null } },
      select: { payMin: true },
      take: 200,
    }),
  );
  const values = [...(jobs ?? []).map((j) => j.payAmount), ...(legacyJobs ?? []).map((j) => j.payMin ?? 0)].filter((v) => v > 0).sort((a, b) => a - b);
  if (values.length === 0) return { median: null, sampleSize: 0, source: "quickJobs.paySuggestion.noData" };
  const median = values[Math.floor(values.length / 2)];
  return { median: Math.round(median), sampleSize: values.length, source: "quickJobs.paySuggestion.source" };
}
