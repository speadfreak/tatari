"use server";

import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { leadSchema } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { headers } from "next/headers";
import { emailChannel, withBrandFooter } from "@/lib/notify";
import { audit } from "@/lib/audit";

export type LeadState = { error?: string; ok?: boolean; dup?: boolean } | null;

/** Contact / partner / demo / support / waitlist — all become real leads. */
export async function submitLeadAction(_prev: LeadState, formData: FormData): Promise<LeadState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };

  const h = await headers();
  const ip = clientIp(h);
  if (!rateLimit(`lead:${ip}`, 5, 30 * 60_000).ok) return { error: "RATE_LIMITED" };

  const type = String(formData.get("type") ?? "CONTACT");
  const validTypes = ["CONTACT", "PARTNER", "DEMO", "SUPPORT", "REPORT"] as const;
  const parsed = leadSchema.safeParse({
    type: (validTypes as readonly string[]).includes(type) ? type : "CONTACT",
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone") ?? undefined,
    organization: formData.get("organization") ?? undefined,
    message: formData.get("message"),
  });
  if (!parsed.success) return { error: "INVALID" };

  const lead = await safeDb(() => prisma.leadInquiry.create({ data: parsed.data }));
  if (!lead) return { error: "DB_ERROR" };

  await emailChannel.send({
    to: process.env.EMAIL_FROM ?? "admin@tatari.local",
    subject: `[Tatari ${parsed.data.type}] New lead from ${parsed.data.name}`,
    body: withBrandFooter(parsed.data.message),
    meta: { leadId: lead.id, email: parsed.data.email, org: parsed.data.organization },
  });
  await audit({ action: "CREATE", entity: "LeadInquiry", entityId: lead.id, after: { type: parsed.data.type }, ip });
  return { ok: true };
}
