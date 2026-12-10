"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { can, ADMIN_ROLES } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { clientIp } from "@/lib/rate-limit";
import { getFees, setFees, DEFAULT_FEES, type FeeConfig } from "@/lib/fees";

export type AdminState = { error?: string; ok?: boolean } | null;

async function guard(permission: Parameters<typeof can>[1]) {
  if (!isDbConfigured()) return null;
  const user = await getSessionUser();
  if (!user || !can(user.role, permission)) return null;
  const h = await headers();
  return { user, ip: clientIp(h) };
}

export async function decideVerificationAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("admin.verify");
  if (!g) return { error: "FORBIDDEN" };

  const id = String(formData.get("requestId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const levelMap: Record<string, number> = { IDENTITY: 2, SKILL: 3, EMPLOYER: 2, AGENT: 2 };
  if (!id || !["approve", "reject"].includes(decision)) return { error: "INVALID" };

  const done = await safeDb(async () => {
    const req = await prisma.verificationRequest.findUnique({ where: { id }, include: { user: true } });
    if (!req || req.status !== "PENDING") return null;
    // Self-approval blocked — verifier cannot approve their own request
    if (req.userId === g.user.id) return null;
    const approved = decision === "approve";
    const updated = await prisma.verificationRequest.update({
      where: { id },
      data: { status: approved ? "APPROVED" : "REJECTED", reviewerId: g.user.id, reviewedAt: new Date() },
    });
    if (approved) {
      await prisma.user.update({
        where: { id: req.userId },
        data: { verificationLevel: Math.max(req.user.verificationLevel, levelMap[req.type] ?? 1) },
      });
      await prisma.notification.create({
        data: { userId: req.userId, title: "Verification update", body: `Your ${req.type.toLowerCase()} verification was approved.`, type: "VERIFICATION", link: "/app/worker" },
      });
    }
    return updated;
  });
  if (!done) return { error: "UNAVAILABLE" };

  await audit({ action: decision === "approve" ? "APPROVE" : "REJECT", entity: "VerificationRequest", entityId: id, actorId: g.user.id, ip: g.ip });
  revalidatePath("/admin/verification");
  return { ok: true };
}

export async function toggleUserActiveAction(formData: FormData): Promise<void> {
  const g = await guard("admin.users");
  if (!g) return;
  const id = String(formData.get("userId") ?? "");
  const suspend = String(formData.get("suspend") ?? "true") === "true";
  if (!id || id === g.user.id) return;

  const done = await safeDb(async () => {
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return null;
    // Super Admin only: cannot suspend another Super Admin
    if (target.role === "SUPER_ADMIN" && g.user.role !== "SUPER_ADMIN") return null;
    const updated = await prisma.user.update({ where: { id }, data: { isActive: !suspend } });
    if (suspend) await prisma.session.deleteMany({ where: { userId: id } });
    return updated;
  });
  if (done) {
    await audit({ action: suspend ? "SUSPEND" : "RESTORE", entity: "User", entityId: id, actorId: g.user.id, after: { isActive: !suspend }, ip: g.ip });
    revalidatePath("/admin/users");
  }
}

export async function moderateJobAction(formData: FormData): Promise<void> {
  const g = await guard("admin.moderate");
  if (!g) return;
  const id = String(formData.get("jobId") ?? "");
  const status = String(formData.get("status") ?? "");
  const allowed = ["PUBLISHED", "PAUSED", "CLOSED", "FLAGGED"] as const;
  if (!id || !(allowed as readonly string[]).includes(status)) return;
  const done = await safeDb(() => prisma.job.update({ where: { id }, data: { status: status as (typeof allowed)[number] } }));
  if (done) {
    await audit({ action: "UPDATE", entity: "Job", entityId: id, actorId: g.user.id, after: { status }, ip: g.ip });
    revalidatePath("/admin/moderation");
    revalidatePath("/browse/jobs");
  }
}

export async function updateFeesAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const g = await guard("admin.settings");
  if (!g) return { error: "FORBIDDEN" };

  const percent = Number(formData.get("serviceCommissionPercent"));
  if (!Number.isFinite(percent) || percent < 0 || percent > 30) return { error: "INVALID" };

  const before = await getFees();
  const next: FeeConfig = { ...DEFAULT_FEES, ...before, serviceCommissionPercent: Math.round(percent * 100) / 100 };
  const ok = await setFees(next);
  if (!ok) return { error: "DB_ERROR" };
  await audit({ action: "CONFIG", entity: "PlatformSetting", entityId: "fees", actorId: g.user.id, before, after: next, ip: g.ip });
  revalidatePath("/admin/settings");
  revalidatePath("/pricing");
  return { ok: true };
}

export async function toggleFeatureFlagAction(formData: FormData): Promise<void> {
  const g = await guard("admin.settings");
  if (!g) return;
  const key = String(formData.get("key") ?? "");
  const enabled = String(formData.get("enabled") ?? "false") === "true";
  const done = await safeDb(() => prisma.featureFlag.upsert({ where: { key }, update: { enabled }, create: { key, enabled } }));
  if (done) {
    await audit({ action: "CONFIG", entity: "FeatureFlag", entityId: key, actorId: g.user.id, after: { enabled }, ip: g.ip });
    revalidatePath("/admin/settings");
  }
}

/* ---------- Experience settings (Super Admin) ---------- */

const HERO_MODES = new Set(["scene", "photo", "video"]);
const MOTION_QUALITIES = new Set(["auto", "high", "medium", "low"]);

export async function setExperienceSettingsAction(formData: FormData): Promise<void> {
  const g = await guard("admin.settings");
  if (!g) return;

  const updates: { key: string; value: string }[] = [];

  const heroMode = String(formData.get("hero_mode") ?? "scene");
  if (HERO_MODES.has(heroMode)) updates.push({ key: "hero_mode", value: heroMode });

  const motionQuality = String(formData.get("motion_quality") ?? "auto");
  if (MOTION_QUALITIES.has(motionQuality)) updates.push({ key: "motion_quality", value: motionQuality });

  // Media slot — only stored when all honesty fields are present.
  const mediaUrl = String(formData.get("hero_media_url") ?? "").trim();
  const mediaPoster = String(formData.get("hero_media_poster") ?? "").trim();
  const mediaCredit = String(formData.get("hero_media_credit") ?? "").trim();
  const mediaLicense = String(formData.get("hero_media_license") ?? "").trim();
  if (mediaUrl && mediaCredit && mediaLicense) {
    updates.push({
      key: "hero_media",
      value: JSON.stringify({ url: mediaUrl, poster: mediaPoster, credit: mediaCredit, license: mediaLicense }),
    });
  }

  for (const u of updates) {
    await safeDb(() =>
      prisma.platformSetting.upsert({
        where: { key: u.key },
        update: { value: u.value },
        create: { key: u.key, value: u.value, description: "Experience setting — editable in Super Admin, history-tracked" },
      }),
    );
  }
  await audit({ action: "CONFIG", entity: "PlatformSetting", entityId: "experience", actorId: g.user.id, after: Object.fromEntries(updates.map((u) => [u.key, u.value])), ip: g.ip });
  revalidatePath("/admin/settings");
  revalidatePath("/");
}

export async function handleLeadAction(formData: FormData): Promise<void> {
  const g = await guard("admin.leads");
  if (!g) return;
  const id = String(formData.get("leadId") ?? "");
  const status = String(formData.get("status") ?? "HANDLED");
  if (!id || !["NEW", "HANDLED"].includes(status)) return;
  const done = await safeDb(() => prisma.leadInquiry.update({ where: { id }, data: { status } }));
  if (done) revalidatePath("/admin/leads");
}

export async function updateContentAction(formData: FormData): Promise<void> {
  const g = await guard("admin.content");
  if (!g) return;
  const id = String(formData.get("articleId") ?? "");
  const published = String(formData.get("published") ?? "true") === "true";
  if (!id) return;
  const done = await safeDb(() => prisma.helpArticle.update({ where: { id }, data: { published } }));
  if (done) {
    await audit({ action: "UPDATE", entity: "HelpArticle", entityId: id, actorId: g.user.id, after: { published }, ip: g.ip });
    revalidatePath("/admin/content");
    revalidatePath("/help");
  }
}

/** Super Admin only: change a user's role (never own). */
export async function changeRoleAction(formData: FormData): Promise<void> {
  const g = await guard("admin.users");
  if (!g || g.user.role !== "SUPER_ADMIN") return;
  const id = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "");
  const roles = [...ADMIN_ROLES, "WORKER", "EMPLOYER_OWNER", "CUSTOMER", "AGENT"] as const;
  if (!id || id === g.user.id || !(roles as readonly string[]).includes(role)) return;
  const done = await safeDb(async () => {
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target || target.role === "SUPER_ADMIN") return null;
    return prisma.user.update({ where: { id }, data: { role: role as (typeof roles)[number] } });
  });
  if (done) {
    await audit({ action: "UPDATE", entity: "User.role", entityId: id, actorId: g.user.id, after: { role }, ip: g.ip });
    revalidatePath("/admin/users");
  }
}
