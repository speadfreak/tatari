"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { CONTACT_POLICIES, policyAllows, hasConfirmedRelationship } from "@/lib/contact-policy";

export type ContactState = { error?: string; ok?: boolean; status?: string } | null;

const MAX_MESSAGE = 500;

/**
 * Worker-controlled contact, default OFF.
 *
 * Policies (WorkerProfile.contactPolicy):
 *   NONE          — no contact at all (default: nothing shows on the profile)
 *   CHAT_ONLY     — in-app message requests only (no number sharing)
 *   CALL_REQUEST  — "Request a call": worker is notified and alone decides
 *                   whether to share their number; the number is shown only
 *                   to that specific requester after an explicit share
 *   AFTER_BOOKING — number is shown only to someone with a confirmed
 *                   booking or hired application with this worker
 *
 * Raw phone numbers are NEVER displayed publicly anywhere. Every request,
 * decision and block is audit-logged.
 */


async function ipOf(): Promise<string> {
  const h = await headers();
  return clientIp(h);
}

/** Create a contact request (signed-in users only). */
export async function createContactRequest(_prev: ContactState, formData: FormData): Promise<ContactState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };

  const user = await getSessionUser();
  if (!user) redirect("/login?next=app");

  const ip = await ipOf();
  if (!rateLimit(`contact:${user.id}`, 8, 60 * 60_000).ok) return { error: "RATE_LIMITED" };

  const workerId = String(formData.get("workerId") ?? "");
  const kind = formData.get("kind") === "MESSAGE" ? "MESSAGE" : "CALL";
  const message = String(formData.get("message") ?? "").slice(0, MAX_MESSAGE).trim() || null;
  if (!workerId || workerId === user.id) return { error: "INVALID" };

  const worker = await safeDb(() =>
    prisma.user.findUnique({
      where: { id: workerId },
      select: {
        id: true,
        isActive: true,
        role: true,
        username: true,
        workerProfile: { select: { contactPolicy: true } },
      },
    }),
  );
  const policy = worker?.workerProfile?.contactPolicy ?? "NONE";
  if (!worker?.isActive || (worker.role !== "WORKER" && worker.role !== "AGENT")) return { error: "INVALID" };
  if (!policyAllows(policy)) return { error: "POLICY_OFF" };

  // Blocked requesters see a quiet "not accepting" state — no enumeration.
  const blocked = await prisma.contactBlock.findUnique({
    where: { ownerId_blockedUserId: { ownerId: workerId, blockedUserId: user.id } },
    select: { id: true },
  });
  if (blocked) return { error: "POLICY_OFF" };

  if (policy === "AFTER_BOOKING") {
    const allowed = await hasConfirmedRelationship(workerId, user.id);
    if (!allowed) return { error: "NEEDS_BOOKING" };
  }

  // One live request per requester/worker pair.
  const existing = await prisma.contactRequest.findFirst({
    where: { workerId, requesterId: user.id, status: "PENDING" },
    select: { id: true },
  });
  if (existing) return { ok: true, status: "PENDING" };

  const created = await safeDb(() =>
    prisma.contactRequest.create({
      data: { workerId, requesterId: user.id, kind, message },
    }),
  );
  if (!created) return { error: "DB_ERROR" };

  await prisma.notification.create({
    data: {
      userId: workerId,
      title: kind === "CALL" ? "New call request" : "New message request",
      body: `${user.name} sent you a contact request${message ? `: “${message.slice(0, 120)}”` : ""}. Decide in your dashboard — your number stays private until you choose to share it.`,
      type: "CONTACT_REQUEST",
      link: "/app/worker/notifications",
    },
  });
  await audit({
    action: "CREATE",
    entity: "ContactRequest",
    entityId: created.id,
    actorId: user.id,
    after: { workerId, kind, policy },
    ip,
  });

  revalidatePath(`/workers/${worker.username}`);
  return { ok: true, status: "PENDING" };
}

/** The worker decides: share my number with this requester, or decline. */
export async function decideContactRequest(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const id = String(formData.get("id") ?? "");
  const decision = formData.get("decision") === "SHARED" ? "SHARED" : "DECLINED";

  const req = await safeDb(() =>
    prisma.contactRequest.findUnique({ where: { id }, select: { id: true, workerId: true, requesterId: true, status: true } }),
  );
  if (!req || req.workerId !== user.id || req.status !== "PENDING") return;

  await safeDb(() =>
    prisma.contactRequest.update({
      where: { id },
      data: { status: decision, decidedAt: new Date() },
    }),
  );
  await prisma.notification.create({
    data: {
      userId: req.requesterId,
      title: decision === "SHARED" ? "Call request accepted" : "Call request declined",
      body:
        decision === "SHARED"
          ? `${user.name} accepted your contact request. You can now see their number on their profile.`
          : `${user.name} declined your contact request. Your request stays private.`,
      type: "CONTACT_DECISION",
      link: "/dashboard",
    },
  });
  await audit({
    action: decision === "SHARED" ? "APPROVE" : "REJECT",
    entity: "ContactRequest",
    entityId: id,
    actorId: user.id,
  });
  revalidatePath("/app/worker/notifications");
}

/** Block a requester (also reports to moderation — both, as one action). */
export async function blockContactRequester(formData: FormData): Promise<void> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const requestId = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "").slice(0, 300) || "Blocked from contact requests";

  const req = await safeDb(() =>
    prisma.contactRequest.findUnique({
      where: { id: requestId },
      select: { id: true, workerId: true, requesterId: true },
    }),
  );
  if (!req || req.workerId !== user.id) return;

  await safeDb(() =>
    prisma.contactBlock.upsert({
      where: { ownerId_blockedUserId: { ownerId: user.id, blockedUserId: req.requesterId } },
      update: {},
      create: { ownerId: user.id, blockedUserId: req.requesterId, reason },
    }),
  );
  await safeDb(() =>
    prisma.contactRequest.updateMany({
      where: { id: requestId, status: "PENDING" },
      data: { status: "DECLINED", decidedAt: new Date() },
    }),
  );
  await prisma.report.create({
    data: { reporterId: user.id, targetType: "CONTACT", targetId: req.requesterId, reason },
  });
  await audit({
    action: "SUSPEND",
    entity: "ContactBlock",
    entityId: req.requesterId,
    actorId: user.id,
    after: { reason },
  });
  revalidatePath("/app/worker/notifications");
}

/** Update the worker's contact policy from settings. */
export async function updateContactPolicy(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };

  const policy = String(formData.get("contactPolicy") ?? "");
  const valid = CONTACT_POLICIES.some((p) => p.value === policy);
  if (!valid) return { error: "INVALID" };

  const updated = await safeDb(() =>
    prisma.workerProfile.upsert({
      where: { userId: user.id },
      update: { contactPolicy: policy },
      create: { userId: user.id, contactPolicy: policy },
      select: { id: true },
    }),
  );
  if (!updated) return { error: "DB_ERROR" };

  await audit({ action: "CONFIG", entity: "WorkerProfile.contactPolicy", entityId: user.id, actorId: user.id, after: { policy } });
  revalidatePath("/app/worker/settings");
  revalidatePath("/workers/" + (user.username ?? ""));
  return { ok: true };
}
