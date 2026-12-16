"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { dbRateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { createLinkCode } from "@/lib/line/runtime";
import { can, type Permission } from "@/lib/rbac";

export type LineState = { error?: string; ok?: boolean; message?: string; code?: string; id?: string } | null;

/* ------------------------- Worker: link my ID -------------------------- */

export async function createLineLinkCodeAction(
  channel: "TELEGRAM" | "SMS",
  _prev?: LineState,
  _formData?: FormData,
): Promise<LineState> {
  const user = await getSessionUser();
  if (!user) return { error: "NOT_LOGGED_IN" };
  if (!isDbConfigured) return { error: "DB_UNAVAILABLE" };
  const limited = await dbRateLimit(`line:link:${user.id}`, 5, 300_000);
  if (!limited.ok) return { error: "RATE_LIMITED" };
  const { code, error } = await createLinkCode(user.id, channel);
  if (error) return { error };
  return { ok: true, code };
}

/* --------------------------- Admin: channels --------------------------- */

const channelSchema = z.object({
  channel: z.enum(["TELEGRAM", "SMS", "USSD", "WHATSAPP"]),
  enabled: z.boolean(),
  note: z.string().max(300).optional().or(z.literal("")),
});

export async function setLineChannelAction(
  _prev: LineState,
  formData: FormData,
): Promise<LineState> {
  const user = await getSessionUser();
  if (!user) return { error: "NOT_LOGGED_IN" };
  if (!can(user.role, "admin.settings" as Permission)) return { error: "FORBIDDEN" };
  if (!isDbConfigured) return { error: "DB_UNAVAILABLE" };

  const parsed = channelSchema.safeParse({
    channel: formData.get("channel"),
    enabled: formData.get("enabled") === "true",
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return { error: "INVALID_INPUT" };

  const existing = await safeDb(() =>
    prisma.lineChannelConfig.findUnique({ where: { channel: parsed.data.channel } }),
  );
  // Kill switch semantics: a channel can only be ENABLED if its adapter is
  // genuinely connected. Enabling Telegram without a token would be a lie.
  const { lineAdapters } = await import("@/lib/line/channels");
  const connected = lineAdapters[parsed.data.channel].connected();
  if (parsed.data.enabled && !connected) {
    return { error: "NOT_CONNECTED — a channel can only be enabled after its provider is configured and verified." };
  }

  await safeDb(() =>
    prisma.lineChannelConfig.upsert({
      where: { channel: parsed.data.channel },
      create: { channel: parsed.data.channel, enabled: parsed.data.enabled, note: parsed.data.note || null },
      update: { enabled: parsed.data.enabled, note: parsed.data.note || null },
    }),
  );
  await audit({
    action: "CONFIG",
    entity: "LineChannelConfig",
    entityId: parsed.data.channel,
    actorId: user.id,
    before: existing ? { enabled: existing.enabled } : undefined,
    after: { enabled: parsed.data.enabled },
  });
  revalidatePath("/admin/line");
  return { ok: true, message: "Saved" };
}

export async function clearLineOptOutAction(_prev: LineState, formData: FormData): Promise<LineState> {
  const user = await getSessionUser();
  if (!user) return { error: "NOT_LOGGED_IN" };
  if (!can(user.role, "admin.leads" as Permission)) return { error: "FORBIDDEN" };
  if (!isDbConfigured) return { error: "DB_UNAVAILABLE" };
  const id = z.string().cuid().safeParse(formData.get("id"));
  if (!id.success) return { error: "INVALID_INPUT" };
  await safeDb(() => prisma.lineOptOut.delete({ where: { id: id.data } }).catch(() => null));
  await safeDb(() =>
    prisma.lineIdentity.updateMany({ where: { optedOut: true, address: formData.get("address")?.toString() ?? "" }, data: { optedOut: false } }),
  );
  await audit({ action: "UPDATE", entity: "LineOptOut", entityId: id.data, actorId: user.id, after: { cleared: true } });
  revalidatePath("/admin/line");
  return { ok: true, message: "Opt-out cleared" };
}

const menuTextSchema = z.object({
  menuKey: z.string().min(2).max(60),
  textAm: z.string().min(1).max(1000),
  textEn: z.string().min(1).max(1000),
});

export async function saveLineMenuTextAction(_prev: LineState, formData: FormData): Promise<LineState> {
  const user = await getSessionUser();
  if (!user) return { error: "NOT_LOGGED_IN" };
  if (!can(user.role, "admin.content" as Permission)) return { error: "FORBIDDEN" };
  if (!isDbConfigured) return { error: "DB_UNAVAILABLE" };
  const parsed = menuTextSchema.safeParse({
    menuKey: formData.get("menuKey"),
    textAm: formData.get("textAm"),
    textEn: formData.get("textEn"),
  });
  if (!parsed.success) return { error: "INVALID_INPUT" };
  await safeDb(() =>
    prisma.lineMenuText.upsert({
      where: { menuKey: parsed.data.menuKey },
      create: { ...parsed.data, updatedById: user.id },
      update: { ...parsed.data, updatedById: user.id },
    }),
  );
  await audit({ action: "CONFIG", entity: "LineMenuText", entityId: parsed.data.menuKey, actorId: user.id });
  revalidatePath("/admin/line");
  return { ok: true, message: "Saved" };
}

/* --------------------- Agent console: register in taps ------------------- */

const agentRegisterSchema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().regex(/^\+?[0-9]{9,15}$/),
  subCity: z.string().min(2).max(60),
  tradeSlug: z.string().min(2).max(60),
  consent: z.string().min(2),
});

export async function agentRegisterLineWorkerAction(
  _prev: LineState,
  formData: FormData,
): Promise<LineState> {
  const user = await getSessionUser();
  if (!user) return { error: "NOT_LOGGED_IN" };
  if (!isDbConfigured) return { error: "DB_UNAVAILABLE" };
  if (user.role !== "AGENT" && !can(user.role, "admin.users" as Permission)) {
    return { error: "FORBIDDEN" };
  }
  const limited = await dbRateLimit(`line:agent-reg:${user.id}`, 30, 3600_000);
  if (!limited.ok) return { error: "RATE_LIMITED" };

  const parsed = agentRegisterSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "INVALID_INPUT" };
  if (parsed.data.consent !== "yes") return { error: "CONSENT_REQUIRED" };

  const existingUser = await safeDb(() =>
    prisma.user.findUnique({ where: { phone: parsed.data.phone }, select: { id: true } }),
  );
  if (existingUser) return { error: "PHONE_ALREADY_REGISTERED" };

  const created = await safeDb(() =>
    prisma.$transaction(async (tx) => {
      const worker = await tx.user.create({
        data: { name: parsed.data.name, phone: parsed.data.phone, role: "WORKER", language: "am" },
        select: { id: true },
      });
      await tx.workerProfile.create({ data: { userId: worker.id, subCity: parsed.data.subCity } });
      const skill = await tx.skill.findUnique({ where: { slug: parsed.data.tradeSlug }, select: { id: true } });
      const profile = await tx.workerProfile.findUnique({ where: { userId: worker.id }, select: { id: true } });
      if (skill && profile) {
        await tx.workerSkill.create({ data: { workerId: profile.id, skillId: skill.id, level: 1 } });
      }
      const identity = await tx.lineIdentity.create({
        data: {
          userId: worker.id,
          channel: "SMS",
          address: parsed.data.phone,
          verified: true,
          language: "am",
          linkedAt: new Date(),
        },
        select: { id: true },
      });
      return { workerId: worker.id, identityId: identity.id };
    }),
  );
  if (!created) return { error: "CREATE_FAILED" };

  await audit({
    action: "CREATE",
    entity: "AgentLineRegistration",
    entityId: created.workerId,
    actorId: user.id,
    after: { consentLogged: true, channel: "SMS", trade: parsed.data.tradeSlug },
  });
  revalidatePath("/app/agent/line");
  return { ok: true, message: "Worker registered — ID card is printable below", id: created.workerId };
}
