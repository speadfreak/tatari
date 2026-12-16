"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { dbRateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { can, type Permission } from "@/lib/rbac";
import { aggregateInsights, filterConsentedRows, scopeHash, DEFAULT_K } from "@/lib/insights/kanonymity";

export type InsightsState = { error?: string; ok?: boolean; message?: string } | null;

/* --------------------------- Worker consent ----------------------------- */

export async function setInsightConsentAction(_prev: InsightsState, formData: FormData): Promise<InsightsState> {
  const user = await getSessionUser();
  if (!user) return { error: "NOT_LOGGED_IN" };
  if (!isDbConfigured) return { error: "DB_UNAVAILABLE" };
  const granted = formData.get("granted") === "true";
  const purpose = "ANON_STATS";

  const existing = await safeDb(() =>
    prisma.insightConsent.findUnique({ where: { userId_purpose: { userId: user.id, purpose } }, select: { id: true, granted: true } }),
  );
  await safeDb(() =>
    prisma.insightConsent.upsert({
      where: { userId_purpose: { userId: user.id, purpose } },
      create: { userId: user.id, purpose, granted, revokedAt: granted ? null : new Date() },
      update: { granted, revokedAt: granted ? null : new Date() },
    }),
  );
  await audit({ action: "CONFIG", entity: "InsightConsent", entityId: user.id, actorId: user.id, before: existing ?? undefined, after: { granted } });
  revalidatePath("/insights");
  revalidatePath("/app/insights");
  return { ok: true, message: granted ? "Consent granted — you can revoke it any time" : "Consent revoked" };
}

/* ----------------------------- Admin ops -------------------------------- */

const generateSchema = z.object({
  k: z.coerce.number().int().min(3).max(20).optional(),
  days: z.coerce.number().int().min(7).max(365).optional(),
});

export async function generateInsightSnapshotAction(_prev: InsightsState, formData: FormData): Promise<InsightsState> {
  const user = await getSessionUser();
  if (!user) return { error: "NOT_LOGGED_IN" };
  if (!can(user.role, "admin.settings" as Permission)) return { error: "FORBIDDEN" };
  if (!isDbConfigured) return { error: "DB_UNAVAILABLE" };
  const parsed = generateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "INVALID_INPUT" };
  const k = parsed.data.k ?? DEFAULT_K;
  const days = parsed.data.days ?? 30;
  const periodEnd = new Date();
  const periodStart = new Date(periodEnd.getTime() - days * 86_400_000);

  // ONLY consented, active workers enter aggregation.
  const consented = await safeDb(() =>
    prisma.insightConsent.findMany({ where: { purpose: "ANON_STATS", granted: true, revokedAt: null }, select: { userId: true } }),
  );
  const consentedIds = new Set((consented ?? []).map((c) => c.userId));

  const workers = await safeDb(() =>
    prisma.user.findMany({
      where: { isActive: true, workerProfile: { isNot: null } },
      select: {
        id: true,
        workerProfile: {
          select: { subCity: true, expectedDailyPay: true, experienceYears: true, quickJobsCompleted: true, skills: { select: { skill: { select: { slug: true } }, level: true }, take: 3, orderBy: { level: "desc" } } },
        },
      },
      take: 5000,
    }),
  );
  if (!workers) return { error: "AGGREGATION_FAILED" };

  const rows = workers
    .filter((w) => w.workerProfile)
    .map((w) => ({
      userId: w.id,
      subCity: w.workerProfile?.subCity ?? null,
      tradeSlug: w.workerProfile?.skills[0]?.skill.slug ?? null,
      expectedDailyPay: w.workerProfile?.expectedDailyPay ?? null,
      experienceYears: w.workerProfile?.experienceYears ?? null,
      quickJobsCompleted: w.workerProfile?.quickJobsCompleted ?? 0,
    }));

  const result = aggregateInsights(filterConsentedRows(rows, consentedIds), k);

  // Whole-scope snapshot (ALL). Per-cell snapshots can be added later.
  const scope = { subCity: undefined, tradeSlug: undefined };
  const hash = scopeHash(scope);
  await safeDb(() =>
    prisma.insightSnapshot.upsert({
      where: { periodStart_periodEnd_scopeHash: { periodStart, periodEnd, scopeHash: hash } },
      create: {
        periodStart,
        periodEnd,
        scopeHash: hash,
        scope: JSON.stringify(scope),
        metrics: JSON.stringify(result.cells),
        k: result.k,
        suppressedCells: result.suppressedCells,
        contributingWorkers: result.contributingWorkers,
        generatedBy: "MANUAL",
      },
      update: {
        metrics: JSON.stringify(result.cells),
        k: result.k,
        suppressedCells: result.suppressedCells,
        contributingWorkers: result.contributingWorkers,
        generatedBy: "MANUAL",
      },
    }),
  );
  await audit({
    action: "CONFIG",
    entity: "InsightSnapshot",
    entityId: hash,
    actorId: user.id,
    after: { k, cells: result.cells.length, suppressed: result.suppressedCells, workers: result.contributingWorkers },
  });
  revalidatePath("/admin/insights");
  revalidatePath("/insights");
  return {
    ok: true,
    message: `Snapshot built: ${result.cells.length} cells published, ${result.suppressedCells} suppressed below k=${k}, from ${result.contributingWorkers} consented workers`,
  };
}

export async function publishInsightSnapshotAction(_prev: InsightsState, formData: FormData): Promise<InsightsState> {
  const user = await getSessionUser();
  if (!user) return { error: "NOT_LOGGED_IN" };
  if (!can(user.role, "admin.settings" as Permission)) return { error: "FORBIDDEN" };
  if (!isDbConfigured) return { error: "DB_UNAVAILABLE" };
  const id = z.string().cuid().safeParse(formData.get("id"));
  const publish = formData.get("publish") === "true";
  if (!id.success) return { error: "INVALID_INPUT" };
  await safeDb(() =>
    prisma.insightSnapshot.update({
      where: { id: id.data },
      data: { published: publish, publishedAt: publish ? new Date() : null },
    }),
  );
  await audit({ action: "CONFIG", entity: "InsightSnapshot", entityId: id.data, actorId: user.id, after: { published: publish } });
  revalidatePath("/insights");
  revalidatePath("/admin/insights");
  return { ok: true, message: publish ? "Published" : "Unpublished" };
}
