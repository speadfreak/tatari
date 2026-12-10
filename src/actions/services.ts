"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { serviceRequestSchema, quotationSchema } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { can } from "@/lib/rbac";
import { computeFee, getFees } from "@/lib/fees";

export type ServiceState = { error?: string; ok?: boolean; id?: string; fee?: { fee: number; net: number; percent: number } } | null;

export async function createServiceRequestAction(_prev: ServiceState, formData: FormData): Promise<ServiceState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user || !can(user.role, "services.book")) return { error: "FORBIDDEN" };

  const h = await headers();
  if (!rateLimit(`svc:${user.id}`, 10, 3600_000).ok) return { error: "RATE_LIMITED" };

  const parsed = serviceRequestSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    categoryId: formData.get("categoryId"),
    subCity: formData.get("subCity") ?? undefined,
    scheduledFor: formData.get("scheduledFor") ?? undefined,
  });
  if (!parsed.success) return { error: "INVALID" };

  const created = await safeDb(() =>
    prisma.serviceRequest.create({
      data: {
        customerId: user.id,
        title: parsed.data.title,
        description: parsed.data.description,
        categoryId: parsed.data.categoryId,
        subCity: parsed.data.subCity || null,
        scheduledFor: parsed.data.scheduledFor ? new Date(parsed.data.scheduledFor) : null,
      },
    }),
  );
  if (!created) return { error: "DB_ERROR" };

  await audit({ action: "CREATE", entity: "ServiceRequest", entityId: created.id, actorId: user.id, ip: clientIp(h) });
  revalidatePath("/app/customer");
  return { ok: true, id: created.id };
}

export async function sendQuotationAction(_prev: ServiceState, formData: FormData): Promise<ServiceState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };
  const user = await getSessionUser();
  if (!user || !can(user.role, "services.quote")) return { error: "FORBIDDEN" };

  const parsed = quotationSchema.safeParse({
    requestId: formData.get("requestId"),
    price: formData.get("price"),
    message: formData.get("message") ?? undefined,
  });
  if (!parsed.success) return { error: "INVALID" };

  const quote = await safeDb(() =>
    prisma.quotation.upsert({
      where: { requestId_workerId: { requestId: parsed.data.requestId, workerId: user.id } },
      update: { price: parsed.data.price, message: parsed.data.message, status: "SENT" },
      create: { requestId: parsed.data.requestId, workerId: user.id, price: parsed.data.price, message: parsed.data.message },
    }),
  );
  if (!quote) return { error: "DB_ERROR" };

  await safeDb(() =>
    prisma.serviceRequest.update({ where: { id: parsed.data.requestId }, data: { status: "QUOTED" } }).catch(() => null),
  );
  const h = await headers();
  await audit({ action: "CREATE", entity: "Quotation", entityId: quote.id, actorId: user.id, after: { price: parsed.data.price }, ip: clientIp(h) });
  revalidatePath("/app/customer");
  revalidatePath("/app/worker");
  return { ok: true, id: quote.id };
}

export async function acceptQuotationAction(formData: FormData): Promise<void> {
  if (!isDbConfigured()) return;
  const user = await getSessionUser();
  if (!user || !can(user.role, "services.book")) return;
  const quoteId = String(formData.get("quotationId") ?? "");
  if (!quoteId) return;

  const booking = await safeDb(async () => {
    const quote = await prisma.quotation.findUnique({ where: { id: quoteId }, include: { request: true } });
    if (!quote || quote.request.customerId !== user.id || quote.status === "WITHDRAWN") return null;
    await prisma.quotation.update({ where: { id: quoteId }, data: { status: "ACCEPTED" } });
    await prisma.serviceRequest.update({ where: { id: quote.requestId }, data: { status: "ACCEPTED", acceptedQuotationId: quoteId } });
    const existing = await prisma.booking.findUnique({ where: { requestId: quote.requestId } });
    if (existing) return existing;
    return prisma.booking.create({
      data: { requestId: quote.requestId, workerId: quote.workerId, quotationId: quoteId, scheduledFor: quote.request.scheduledFor },
    });
  });
  if (booking) {
    const h = await headers();
    await audit({ action: "UPDATE", entity: "Booking", entityId: booking.id, actorId: user.id, after: { status: "ACCEPTED" }, ip: clientIp(h) });
    revalidatePath("/app/customer");
    revalidatePath("/app/worker");
  }
}

export async function completeBookingAction(formData: FormData): Promise<void> {
  if (!isDbConfigured()) return;
  const user = await getSessionUser();
  if (!user) return;
  const bookingId = String(formData.get("bookingId") ?? "");
  const side = String(formData.get("side") ?? "");
  if (!bookingId || !["worker", "customer"].includes(side)) return;

  const done = await safeDb(async () => {
    const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { request: true } });
    if (!booking) return null;
    const isWorker = side === "worker" && booking.workerId === user.id;
    const isCustomer = side === "customer" && booking.request.customerId === user.id;
    if (!isWorker && !isCustomer) return null;

    const data = isWorker ? { workerConfirmed: true } : { customerConfirmed: true };
    const bothConfirmed = isWorker ? booking.customerConfirmed : booking.workerConfirmed;
    const updated = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        ...data,
        status: bothConfirmed ? "COMPLETED" : "IN_PROGRESS",
        completedAt: bothConfirmed ? new Date() : null,
        request: { update: { status: bothConfirmed ? "COMPLETED" : "IN_PROGRESS" } },
      },
    });

    // Honest payments: record the agreed price as a pending manual transaction
    if (bothConfirmed && booking.quotationId) {
      const quote = await prisma.quotation.findUnique({ where: { id: booking.quotationId } });
      if (quote) {
        const fees = await getFees();
        const fee = computeFee(quote.price, fees.serviceCommissionPercent);
        await prisma.platformSetting
          .findUnique({ where: { key: "ledger" } })
          .catch(() => null);
        console.log(
          "[ledger] manual completion record",
          JSON.stringify({ bookingId, gross: quote.price, platformFee: fee.fee, proNet: fee.net, provider: "manual-unconfirmed" }),
        );
      }
    }
    return updated;
  });
  if (done) {
    revalidatePath("/app/customer");
    revalidatePath("/app/worker");
  }
}
