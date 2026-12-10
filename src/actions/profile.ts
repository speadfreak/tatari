"use server";

import { revalidatePath } from "next/cache";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { profileSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { can } from "@/lib/rbac";
import { slugify } from "@/lib/utils";

export type ProfileState = { error?: string; ok?: boolean } | null;

export async function updateWorkerProfileAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user) return { error: "FORBIDDEN" };

  const parsed = profileSchema.safeParse({
    headline: formData.get("headline") ?? undefined,
    bio: formData.get("bio") ?? undefined,
    subCity: formData.get("subCity") ?? undefined,
    radiusKm: formData.get("radiusKm") ?? 10,
    experienceYears: formData.get("experienceYears") ?? 0,
    expectedDailyPay: formData.get("expectedDailyPay") || undefined,
    availability: formData.get("availability") ?? undefined,
    workPassportPublic: formData.get("workPassportPublic") === "on" || formData.get("workPassportPublic") === "true",
  });
  if (!parsed.success) return { error: "INVALID" };

  const updated = await safeDb(() =>
    prisma.workerProfile.upsert({
      where: { userId: user.id },
      update: {
        ...parsed.data,
        subCity: parsed.data.subCity || null,
        passportSlug: parsed.data.workPassportPublic
          ? slugify(`${user.name}-${user.id.slice(-6)}`)
          : undefined,
      },
      create: { ...parsed.data, userId: user.id },
    }),
  );
  if (!updated) return { error: "DB_ERROR" };
  await audit({ action: "UPDATE", entity: "WorkerProfile", entityId: updated.id, actorId: user.id });
  revalidatePath("/app/worker");
  revalidatePath("/app/worker/profile");
  return { ok: true };
}

export async function updateNotificationPrefsAction(formData: FormData): Promise<void> {
  if (!isDbConfigured()) return;
  const user = await getSessionUser();
  if (!user) return;
  const language = String(formData.get("language") ?? user.language);
  await safeDb(() => prisma.user.update({ where: { id: user.id }, data: { language: language === "am" ? "am" : "en" } }));
  revalidatePath("/app/worker");
}

/** Verification request submission (identity / skill / employer). */
export async function requestVerificationAction(formData: FormData): Promise<void> {
  if (!isDbConfigured()) return;
  const user = await getSessionUser();
  if (!user) return;

  const type = String(formData.get("type") ?? "");
  const valid = ["IDENTITY", "SKILL", "EMPLOYER"] as const;
  if (!(valid as readonly string[]).includes(type)) return;

  const created = await safeDb(() =>
    prisma.verificationRequest.create({
      data: {
        userId: user.id,
        type: type as (typeof valid)[number],
        notes: String(formData.get("notes") ?? "").slice(0, 1000) || undefined,
      },
    }),
  );
  if (!created) return;
  await audit({ action: "CREATE", entity: "VerificationRequest", entityId: created.id, actorId: user.id, after: { type } });
  revalidatePath("/app/worker");
}

export async function markNotificationsReadAction(): Promise<void> {
  if (!isDbConfigured()) return;
  const user = await getSessionUser();
  if (!user) return;
  await safeDb(() => prisma.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } }));
  revalidatePath("/app/worker");
}

export async function becomeAgentForWorkerAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const agent = await getSessionUser();
  if (!agent || !can(agent.role, "agent.register")) return { error: "FORBIDDEN" };

  // Assisted registration: consent is mandatory and audit-logged.
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const consent = formData.get("consent") === "on";
  if (!name || name.length < 2 || !consent) return { error: "CONSENT_REQUIRED" };

  const username = `agent_${phone.replace(/\D/g, "").slice(-9)}_${Date.now().toString(36)}`.slice(0, 32);
  const created = await safeDb(() =>
    prisma.user.create({
      data: {
        username,
        name,
        phone: phone || undefined,
        role: "WORKER",
        workerProfile: { create: { headline: "Registered by a Tatari Agent" } },
      },
    }),
  );
  if (!created) return { error: "DB_ERROR" };
  await audit({
    action: "CREATE",
    entity: "User",
    entityId: created.id,
    actorId: agent.id,
    after: { assistedBy: agent.id, consentRecorded: true },
  });
  revalidatePath("/app/agent");
  return { ok: true };
}
