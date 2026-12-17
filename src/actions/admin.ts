"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { can, ADMIN_ROLES } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { clientIp } from "@/lib/rate-limit";
import { getFees, setFees, DEFAULT_FEES, type FeeConfig } from "@/lib/fees";
import {
  HERO_SLOGANS_KEY,
  SECTION_TAGLINES_KEY,
} from "@/lib/experience";
import {
  validateSlogansInput,
  parseSectionTaglines,
  SECTION_TAGLINE_KEYS,
  type SloganItem,
} from "@/lib/slogans";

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

export async function setExperienceSettingsAction(
  _prev: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const g = await guard("admin.settings");
  if (!g) return { error: "Not authorized — Super Admin settings permission required." };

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
  if (mediaUrl && !mediaCredit) {
    return { error: "A media URL is set but the credit is missing — the hero never shows unattributed media. Fill in the credit (or clear the URL) and save again." };
  }
  if (mediaUrl && !mediaLicense) {
    return { error: "A media URL is set but the license is missing — record the rights (or clear the URL) and save again." };
  }
  if (mediaUrl && mediaCredit && mediaLicense) {
    // Optional responsive variants — when provided they upgrade the media
    // slot to AVIF/WebP srcsets + a separate phone crop + blur placeholder.
    // All optional: a single URL works and object-cover handles phones.
    const s = (k: string) => String(formData.get(k) ?? "").trim();
    updates.push({
      key: "hero_media",
      value: JSON.stringify({
        url: mediaUrl,
        poster: mediaPoster,
        credit: mediaCredit,
        license: mediaLicense,
        avif: s("hero_media_avif") || undefined,
        webp: s("hero_media_webp") || undefined,
        portraitUrl: s("hero_media_portrait") || undefined,
        sourceUrl: s("hero_media_source") || undefined,
      }),
    });
  }

  if (updates.length === 0) return { error: "Nothing to save — the values did not change." };

  let saved = true;
  for (const u of updates) {
    const done = await safeDb(() =>
      prisma.platformSetting.upsert({
        where: { key: u.key },
        update: { value: u.value },
        create: { key: u.key, value: u.value, description: "Experience setting — editable in Super Admin, history-tracked" },
      }),
    );
    if (!done) saved = false;
  }
  if (!saved) return { error: "Database not connected — the experience settings were not saved. Try again." };

  await audit({ action: "CONFIG", entity: "PlatformSetting", entityId: "experience", actorId: g.user.id, after: Object.fromEntries(updates.map((u) => [u.key, u.value])), ip: g.ip });
  revalidatePath("/admin/settings");
  revalidatePath("/");
  return { ok: true };
}

/**
 * Remove the hero media override — the bundled licensed photo pack
 * (src/lib/hero-bundle.ts, CC BY-SA 4.0, docs/MEDIA_CREDITS.md) takes
 * over again. History-tracked like every experience change.
 */
export async function resetHeroMediaAction(): Promise<void> {
  const g = await guard("admin.settings");
  if (!g) return;
  await safeDb(() => prisma.platformSetting.deleteMany({ where: { key: "hero_media" } }));
  await audit({ action: "CONFIG", entity: "PlatformSetting", entityId: "hero_media", actorId: g.user.id, after: { reset: "bundled licensed pack" }, ip: g.ip });
  revalidatePath("/admin/settings");
  revalidatePath("/");
}

/**
 * Apply an uploaded media pack (device upload via
 * /api/admin/media-upload) as the live hero background. The bytes are
 * already stored (MediaVariant rows); this writes the hero_media
 * PlatformSetting pointing at /api/media/<packId>/… URLs with the
 * required honesty fields — credit and license are mandatory, and the
 * hero mode flips to "photo" (an uploaded pack nobody can see would be
 * a dead button). History-tracked.
 */
export async function setHeroMediaPackAction(
  _prev: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const g = await guard("admin.settings");
  if (!g) return { error: "Not authorized — Super Admin settings permission required." };

  const packId = String(formData.get("pack_id") ?? "").trim();
  const credit = String(formData.get("pack_credit") ?? "").trim().slice(0, 160);
  const license = String(formData.get("pack_license") ?? "").trim().slice(0, 160);
  const sourceName = String(formData.get("pack_source_name") ?? "").trim().slice(0, 200);
  const blur = String(formData.get("pack_blur") ?? "").trim();

  if (!packId || !credit || !license) {
    return { error: "Credit and license are both required — the hero never shows unattributed media. Fill them in and apply again." };
  }
  if (!/^m[0-9a-z]{6,20}$/.test(packId)) {
    return { error: "The upload pack reference is invalid — upload the image again and apply the fresh pack." };
  }
  if (!/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(blur) || blur.length > 12_000) {
    return { error: "The blur placeholder data is invalid — upload the image again and apply the fresh pack." };
  }

  // Only apply packs that really exist in storage — never a dead link.
  const variantCount = await safeDb(() =>
    prisma.mediaVariant.count({ where: { packId, kind: "hero" } }),
  );
  if (!variantCount) {
    return { error: "This upload is no longer in storage — upload the image again, then apply the fresh pack." };
  }
  if (variantCount < 4) {
    return { error: `This pack is incomplete (${variantCount} variants stored) — upload the image again, then apply the fresh pack.` };
  }

  const { packUrls } = await import("@/lib/media-upload");
  const media = {
    ...packUrls(packId),
    blur,
    poster: "",
    credit,
    license,
    sourceUrl: "",
    sourceName,
  };

  const mediaSaved = await safeDb(() =>
    prisma.platformSetting.upsert({
      where: { key: "hero_media" },
      update: { value: JSON.stringify(media) },
      create: { key: "hero_media", value: JSON.stringify(media), description: "Experience setting — editable in Super Admin, history-tracked" },
    }),
  );
  const modeSaved = await safeDb(() =>
    prisma.platformSetting.upsert({
      where: { key: "hero_mode" },
      update: { value: "photo" },
      create: { key: "hero_mode", value: "photo", description: "Experience setting — editable in Super Admin, history-tracked" },
    }),
  );
  if (!mediaSaved || !modeSaved) {
    return { error: "Could not write the setting — database unavailable. The hero was NOT changed; try again." };
  }

  await audit({
    action: "CONFIG",
    entity: "PlatformSetting",
    entityId: "hero_media",
    actorId: g.user.id,
    after: { applied: "uploaded pack", packId, credit, license, heroMode: "photo", sourceName },
    ip: g.ip,
  });
  revalidatePath("/admin/settings");
  revalidatePath("/");
  return { ok: true };
}

/* ---------- Hero slogans (Super Admin → Experience) ---------- */

/**
 * Save the rotating hero slogan list. Payload is JSON from the editor:
 * [{ en, am, enabled }, …]. Bilingual parity is enforced server-side —
 * the save is refused when an English word lacks its Amharic pair, so the
 * two languages can never drift apart on the live site.
 */
export async function setHeroSlogansAction(
  _prev: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const g = await guard("admin.settings");
  if (!g) return { error: "Not authorized." };

  let pairs: { en: string; am: string; enabled: boolean }[];
  try {
    pairs = JSON.parse(String(formData.get("slogans") ?? "[]")) as typeof pairs;
  } catch {
    return { error: "Could not read the slogan list — reload and try again." };
  }

  const validationError = validateSlogansInput(pairs);
  if (validationError) return { error: validationError };

  const items: SloganItem[] = pairs.map((p) => ({
    en: p.en.trim(),
    am: p.am.trim(),
    enabled: p.enabled !== false,
  }));

  const value = JSON.stringify(items);
  const done = await safeDb(() =>
    prisma.platformSetting.upsert({
      where: { key: HERO_SLOGANS_KEY },
      update: { value },
      create: {
        key: HERO_SLOGANS_KEY,
        value,
        description: "Hero rotating slogan words (EN+AM pairs, enabled flag) — Super Admin editable",
      },
    }),
  );
  if (!done) return { error: "Database not connected — the list was not saved." };

  await audit({
    action: "CONFIG",
    entity: "PlatformSetting",
    entityId: HERO_SLOGANS_KEY,
    actorId: g.user.id,
    after: { words: items.map((i) => `${i.en}/${i.am}${i.enabled ? "" : " (off)"}`) },
    ip: g.ip,
  });
  revalidatePath("/admin/settings");
  revalidatePath("/");
  return { ok: true };
}

/* ---------- Section taglines (Super Admin → Experience) ---------- */

/**
 * Save the seven section taglines. Form fields taglines_<key>_en / _am.
 * Parity rule: a tagline is only saved when BOTH languages are filled —
 * an empty Amharic field keeps the previous value and surfaces an error.
 */
export async function setSectionTaglinesAction(
  _prev: AdminState,
  formData: FormData,
): Promise<AdminState> {
  const g = await guard("admin.settings");
  if (!g) return { error: "Not authorized." };

  const patch: Record<string, { en: string; am: string }> = {};
  for (const key of SECTION_TAGLINE_KEYS) {
    const en = String(formData.get(`taglines_${key}_en`) ?? "").trim();
    const am = String(formData.get(`taglines_${key}_am`) ?? "").trim();
    if (!en && !am) continue; // untouched row — keep current value
    if (!en || !am) {
      return { error: `"${key}": both the English and the Amharic line are required — one-sided saves are refused.` };
    }
    if (en.length > 90 || am.length > 90) {
      return { error: `"${key}": keep taglines under 90 characters.` };
    }
    patch[key] = { en, am };
  }
  if (Object.keys(patch).length === 0) return { error: "Nothing to save." };

  // Merge over the currently stored value (read it back first).
  const currentRows = await safeDb(() =>
    prisma.platformSetting.findMany({ where: { key: SECTION_TAGLINES_KEY } }),
  );
  const current = parseSectionTaglines(currentRows?.[0]?.value) ?? {};
  const merged = { ...current, ...patch };
  const value = JSON.stringify(merged);

  const done = await safeDb(() =>
    prisma.platformSetting.upsert({
      where: { key: SECTION_TAGLINES_KEY },
      update: { value },
      create: {
        key: SECTION_TAGLINES_KEY,
        value,
        description: "Section taglines (EN+AM) for Quick Jobs, Workers, Employers, Customers, Verified, Agents, Investors",
      },
    }),
  );
  if (!done) return { error: "Database not connected — the taglines were not saved." };

  await audit({
    action: "CONFIG",
    entity: "PlatformSetting",
    entityId: SECTION_TAGLINES_KEY,
    actorId: g.user.id,
    after: { updated: Object.keys(patch) },
    ip: g.ip,
  });
  revalidatePath("/admin/settings");
  revalidatePath("/quick-jobs");
  revalidatePath("/workers");
  revalidatePath("/business");
  revalidatePath("/services");
  revalidatePath("/trust");
  revalidatePath("/partners");
  revalidatePath("/about");
  return { ok: true };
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
