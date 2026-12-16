"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { dbRateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { can, type Permission } from "@/lib/rbac";
import {
  DEFAULT_HUB_REVENUE,
  hubRevenueConfigKey,
  quoteIndicativeTotalEtb,
  type HubRevenueConfig,
} from "@/lib/tools-hub/pricing";

export type HubState = { error?: string; ok?: boolean; message?: string; id?: string } | null;

function fail(error: string): HubState {
  return { error };
}

/* ----------------------------- Supplier side ---------------------------- */

const supplierSchema = z.object({
  name: z.string().min(2).max(120),
  kind: z.enum(["TOOLS", "MATERIALS", "BOTH"]),
  city: z.string().max(60).optional().or(z.literal("")),
  subCities: z.string().max(400).optional().or(z.literal("")), // comma-separated
  phone: z.string().max(30).optional().or(z.literal("")),
  aboutNote: z.string().max(1000).optional().or(z.literal("")),
});

export async function registerSupplierAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const limited = await dbRateLimit(`th:reg:${user.id}`, 5, 3600_000);
  if (!limited.ok) return fail("RATE_LIMITED");

  const parsed = supplierSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  const d = parsed.data;

  const supplier = await safeDb(() =>
    prisma.supplier.create({
      data: {
        ownerId: user.id,
        name: d.name,
        kind: d.kind,
        city: d.city || "Addis Ababa",
        subCities: JSON.stringify(
          (d.subCities || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 12),
        ),
        phone: d.phone || null,
        aboutNote: d.aboutNote || null,
        members: { create: { userId: user.id, role: "OWNER" } },
      },
      select: { id: true },
    }),
  );
  if (!supplier) return fail("CREATE_FAILED");
  await audit({ action: "CREATE", entity: "Supplier", entityId: supplier.id, actorId: user.id, after: { name: d.name } });
  revalidatePath("/app/supplier");
  revalidatePath("/tools");
  return { ok: true, message: "Supplier registered — pending verification", id: supplier.id };
}

const catalogItemSchema = z.object({
  supplierId: z.string().cuid(),
  kind: z.enum(["TOOL_RENTAL", "MATERIAL"]),
  name: z.string().min(2).max(120),
  description: z.string().max(500).optional().or(z.literal("")),
  unit: z.enum(["DAY", "BAG", "PCS", "M2", "LITER", "OTHER"]),
  priceEtb: z.coerce.number().min(0).max(10_000_000).optional().or(z.literal("").transform(() => undefined)),
  qtyTotal: z.coerce.number().int().min(1).max(10_000).optional().or(z.literal("").transform(() => undefined)),
});

async function supplierAccess(supplierId: string, userId: string) {
  const supplier = await safeDb(() =>
    prisma.supplier.findUnique({ where: { id: supplierId }, select: { id: true, ownerId: true, status: true } }),
  );
  if (!supplier) return null;
  if (supplier.ownerId === userId) return supplier;
  const member = await safeDb(() =>
    prisma.supplierMember.findUnique({
      where: { supplierId_userId: { supplierId, userId } },
      select: { role: true },
    }),
  );
  return member ? supplier : null;
}

export async function upsertCatalogItemAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const parsed = catalogItemSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  const d = parsed.data;
  const supplier = await supplierAccess(d.supplierId, user.id);
  if (!supplier) return fail("FORBIDDEN");

  const id = formData.get("id")?.toString();
  const data = {
    kind: d.kind,
    name: d.name,
    description: d.description || null,
    unit: d.unit,
    priceEtb: d.priceEtb ?? null, // nullable — only supplier-entered prices exist
    priceUpdatedAt: d.priceEtb != null ? new Date() : null,
    qtyTotal: d.qtyTotal ?? null,
    qtyAvailable: d.qtyTotal ?? null,
  };
  if (id) {
    const existing = await safeDb(() =>
      prisma.catalogItem.findUnique({ where: { id }, select: { id: true, supplierId: true } }),
    );
    if (!existing || existing.supplierId !== d.supplierId) return fail("NOT_FOUND");
    const updated = await safeDb(() => prisma.catalogItem.update({ where: { id }, data, select: { id: true } }));
    if (!updated) return fail("UPDATE_FAILED");
    await audit({ action: "UPDATE", entity: "CatalogItem", entityId: id, actorId: user.id, after: { priceEtb: d.priceEtb ?? null } });
  } else {
    const created = await safeDb(() => prisma.catalogItem.create({ data: { ...data, supplierId: d.supplierId }, select: { id: true } }));
    if (!created) return fail("CREATE_FAILED");
    await audit({ action: "CREATE", entity: "CatalogItem", entityId: created.id, actorId: user.id });
  }
  revalidatePath("/app/supplier");
  revalidatePath("/tools");
  return { ok: true, message: "Saved" };
}

/* ----------------------------- Buyer requests --------------------------- */

const requestSchema = z.object({
  title: z.string().min(2).max(120),
  projectId: z.string().cuid().optional().or(z.literal("")),
  deliverySubCity: z.string().min(2).max(60),
  neededBy: z.string().optional().or(z.literal("")),
  note: z.string().max(1000).optional().or(z.literal("")),
  items: z.string().min(2), // JSON [{name, qty, unit, note}]
});

const itemsSchema = z.array(
  z.object({
    name: z.string().min(1).max(120),
    qty: z.coerce.number().min(0.01).max(100_000),
    unit: z.string().max(12),
    note: z.string().max(200).optional(),
  }),
).min(1).max(40);

export async function createMaterialRequestAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const limited = await dbRateLimit(`th:req:${user.id}`, 20, 3600_000);
  if (!limited.ok) return fail("RATE_LIMITED");

  const parsed = requestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  const d = parsed.data;
  let items: z.infer<typeof itemsSchema>;
  try {
    items = itemsSchema.parse(JSON.parse(d.items));
  } catch {
    return fail("INVALID_ITEMS");
  }

  const created = await safeDb(() =>
    prisma.materialRequest.create({
      data: {
        requesterId: user.id,
        projectId: d.projectId || null,
        title: d.title,
        deliverySubCity: d.deliverySubCity,
        neededBy: d.neededBy ? new Date(d.neededBy) : null,
        note: d.note || null,
        items: { create: items.map((i) => ({ name: i.name, qty: i.qty, unit: i.unit, note: i.note || null })) },
      },
      select: { id: true },
    }),
  );
  if (!created) return fail("CREATE_FAILED");
  await audit({ action: "CREATE", entity: "MaterialRequest", entityId: created.id, actorId: user.id });
  revalidatePath("/app/tools");
  return { ok: true, message: "Request created (draft)", id: created.id };
}

const AI_ITEM_NOTE = "AI-suggested starter list — edit or remove anything before sending.";

export async function aiStarterItemsAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  const trade = formData.get("trade")?.toString().slice(0, 60) ?? "";
  const limited = await dbRateLimit(`th:aistart:${user.id}`, 10, 600_000);
  if (!limited.ok) return fail("RATE_LIMITED");
  // Deterministic rule-based starter lists (labeled, user-editable). No
  // invented prices — quantities are generic guidance only.
  const tradeKey = trade.toLowerCase();
  const lists: Record<string, { name: string; qty: number; unit: string }[]> = {
    masonry: [
      { name: "Cement (50kg)", qty: 20, unit: "BAG" },
      { name: "Sand", qty: 5, unit: "M2" },
      { name: "Concrete block", qty: 300, unit: "PCS" },
      { name: "Level", qty: 2, unit: "PCS" },
    ],
    painting: [
      { name: "Interior paint", qty: 15, unit: "LITER" },
      { name: "Roller set", qty: 3, unit: "PCS" },
      { name: "Drop cloth", qty: 2, unit: "PCS" },
    ],
    welding: [
      { name: "Welding electrodes", qty: 10, unit: "BAG" },
      { name: "Welding mask", qty: 2, unit: "PCS" },
    ],
  };
  const chosen = lists[tradeKey] ?? [
    { name: "Cement (50kg)", qty: 10, unit: "BAG" },
    { name: "Sand", qty: 3, unit: "M2" },
  ];
  return {
    ok: true,
    message: AI_ITEM_NOTE,
    id: JSON.stringify(chosen),
  } as HubState;
}

export async function sendRequestToSuppliersAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const limited = await dbRateLimit(`th:send:${user.id}`, 30, 3600_000);
  if (!limited.ok) return fail("RATE_LIMITED");

  const requestId = z.string().cuid().safeParse(formData.get("requestId"));
  const supplierIds = z.array(z.string().cuid()).min(1).max(8).safeParse(formData.getAll("supplierIds"));
  if (!requestId.success || !supplierIds.success) return fail("INVALID_INPUT");

  const request = await safeDb(() =>
    prisma.materialRequest.findUnique({ where: { id: requestId.data }, select: { id: true, requesterId: true, status: true } }),
  );
  if (!request || request.requesterId !== user.id) return fail("NOT_FOUND");

  // Quote-request fee is 0 by default and shown before sending when > 0.
  const cfg = await getHubRevenueConfig();
  if (cfg.quoteRequestFeeEtb > 0) {
    const feeTotal = cfg.quoteRequestFeeEtb * supplierIds.data.length;
    await audit({ action: "FEE", entity: "MaterialRequest", entityId: request.id, actorId: user.id, after: { feeTotalEtb: feeTotal, disclosed: true } });
  }

  const quotes = await prisma.$transaction(
    supplierIds.data.map((sid) =>
      prisma.supplierQuote.upsert({
        where: { requestId_supplierId: { requestId: request.id, supplierId: sid } },
        create: { requestId: request.id, supplierId: sid },
        update: {},
      }),
    ),
  ).catch(() => null);
  if (!quotes) return fail("SEND_FAILED");

  await safeDb(() => prisma.materialRequest.update({ where: { id: request.id }, data: { status: "SENT" } }));
  await audit({ action: "NOTIFY", entity: "MaterialRequest", entityId: request.id, actorId: user.id, after: { sentTo: supplierIds.data.length } });
  revalidatePath("/app/tools");
  return { ok: true, message: "Request sent to suppliers — waiting for their quotes" };
}

/* ------------------------------ Quotes flow ----------------------------- */

const quoteLineSchema = z.object({
  name: z.string().min(1).max(120),
  qty: z.coerce.number().min(0.01),
  unit: z.string().max(12),
  unitPriceEtb: z.coerce.number().min(0).max(10_000_000).nullable().optional(),
  note: z.string().max(200).optional(),
});

export async function submitQuoteAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");

  const quoteId = z.string().cuid().safeParse(formData.get("quoteId"));
  const linesRaw = formData.get("lines")?.toString() ?? "";
  const note = formData.get("note")?.toString().slice(0, 1000) || null;
  const validUntil = formData.get("validUntil")?.toString();
  if (!quoteId.success) return fail("INVALID_INPUT");

  let lines: z.infer<typeof quoteLineSchema>[];
  try {
    lines = z.array(quoteLineSchema).min(1).max(40).parse(JSON.parse(linesRaw));
  } catch {
    return fail("INVALID_LINES");
  }

  const quote = await safeDb(() =>
    prisma.supplierQuote.findUnique({
      where: { id: quoteId.data },
      select: { id: true, status: true, requestId: true, supplier: { select: { id: true, ownerId: true } } },
    }),
  );
  if (!quote) return fail("NOT_FOUND");
  const access = await supplierAccess(quote.supplier.id, user.id);
  if (!access) return fail("FORBIDDEN");
  if (quote.status === "ACCEPTED") return fail("QUOTE_ALREADY_ACCEPTED");

  // Prices exist only because the supplier typed them. No invention, no defaults.
  await safeDb(() => prisma.quoteLine.deleteMany({ where: { quoteId: quote.id } }));
  await safeDb(() =>
    prisma.quoteLine.createMany({
      data: lines.map((l) => ({
        quoteId: quote.id,
        name: l.name,
        qty: l.qty,
        unit: l.unit,
        unitPriceEtb: l.unitPriceEtb ?? null,
        note: l.note || null,
      })),
    }),
  );
  await safeDb(() =>
    prisma.supplierQuote.update({
      where: { id: quote.id },
      data: { status: "RECEIVED", submittedAt: new Date(), validUntil: validUntil ? new Date(validUntil) : null, supplierNote: note },
    }),
  );
  await safeDb(() => prisma.materialRequest.updateMany({ where: { id: quote.requestId, status: "SENT" }, data: { status: "QUOTING" } }));
  await audit({ action: "CREATE", entity: "SupplierQuote", entityId: quote.id, actorId: user.id, after: { lines: lines.length } });
  revalidatePath("/app/supplier");
  revalidatePath("/app/tools");
  return { ok: true, message: "Quote submitted" };
}

export async function acceptQuoteAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const quoteId = z.string().cuid().safeParse(formData.get("quoteId"));
  if (!quoteId.success) return fail("INVALID_INPUT");

  const quote = await safeDb(() =>
    prisma.supplierQuote.findUnique({
      where: { id: quoteId.data },
      select: { id: true, status: true, requestId: true, request: { select: { requesterId: true } } },
    }),
  );
  if (!quote || quote.request.requesterId !== user.id) return fail("NOT_FOUND");
  if (quote.status !== "RECEIVED") return fail("QUOTE_NOT_RECEIVABLE");

  const lines = await safeDb(() => prisma.quoteLine.findMany({ where: { quoteId: quote.id }, select: { qty: true, unitPriceEtb: true } }));
  const total = quoteIndicativeTotalEtb((lines ?? []).map((l) => ({ qty: l.qty, unitPriceEtb: l.unitPriceEtb })));
  const cfg = await getHubRevenueConfig();

  const full = await safeDb(() =>
    prisma.supplierQuote.findUnique({ where: { id: quote.id }, select: { supplierId: true } }),
  );
  if (!full) return fail("CREATE_FAILED");
  const order = await safeDb(() =>
    prisma.supplierOrder.create({
      data: {
        requestId: quote.requestId,
        quoteId: quote.id,
        supplierId: full.supplierId,
        buyerId: user.id,
        status: "PLACED",
        note: total != null && cfg.orderCommissionPct > 0 ? `Indicative total ${total} ETB; supplier commission ${cfg.orderCommissionPct}%` : null,
        deliveries: { create: { status: "PREPARING" } },
      },
      select: { id: true },
    }).catch(() => null),
  );
  if (!order) return fail("CREATE_FAILED");
  await safeDb(() => prisma.supplierQuote.update({ where: { id: quote.id }, data: { status: "ACCEPTED" } }));
  await safeDb(() => prisma.materialRequest.update({ where: { id: quote.requestId }, data: { status: "ORDERED" } }));
  await audit({ action: "CONFIRM", entity: "SupplierOrder", entityId: order.id, actorId: user.id, after: { indicativeTotalEtb: total } });
  revalidatePath("/app/tools");
  return { ok: true, message: "Order placed — the supplier will confirm and arrange delivery", id: order.id };
}

/* ------------------------------ Order flow ------------------------------ */

const orderStatusSchema = z.enum(["SUPPLIER_CONFIRMED", "OUT_FOR_DELIVERY", "DELIVERED", "DISPUTED", "CANCELLED"]);

export async function supplierOrderUpdateAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const orderId = z.string().cuid().safeParse(formData.get("orderId"));
  const status = orderStatusSchema.safeParse(formData.get("status"));
  const note = formData.get("note")?.toString().slice(0, 500) || null;
  const eta = formData.get("etaDate")?.toString();
  if (!orderId.success || !status.success) return fail("INVALID_INPUT");

  const order = await safeDb(() =>
    prisma.supplierOrder.findUnique({ where: { id: orderId.data }, select: { id: true, supplierId: true, status: true } }),
  );
  if (!order) return fail("NOT_FOUND");
  const supplier = await supplierAccess(order.supplierId, user.id);
  if (!supplier) return fail("FORBIDDEN");

  await safeDb(() => prisma.supplierOrder.update({ where: { id: order.id }, data: { status: status.data } }));
  const deliveryStatus = status.data === "DELIVERED" ? "DELIVERED" : status.data === "OUT_FOR_DELIVERY" ? "OUT_FOR_DELIVERY" : "PREPARING";
  await safeDb(async () => {
    const existing = await prisma.orderDelivery.findFirst({ where: { orderId: order.id }, select: { id: true } });
    if (existing) {
      return prisma.orderDelivery.update({ where: { id: existing.id }, data: { status: deliveryStatus, note, etaDate: eta ? new Date(eta) : null } });
    }
    return prisma.orderDelivery.create({ data: { orderId: order.id, status: deliveryStatus, note, etaDate: eta ? new Date(eta) : null } });
  });
  await audit({ action: "TRANSITION", entity: "SupplierOrder", entityId: order.id, actorId: user.id, before: order.status, after: status.data });
  revalidatePath("/app/supplier");
  return { ok: true, message: "Updated" };
}

export async function buyerConfirmReceiptAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const orderId = z.string().cuid().safeParse(formData.get("orderId"));
  if (!orderId.success) return fail("INVALID_INPUT");
  const order = await safeDb(() =>
    prisma.supplierOrder.findUnique({ where: { id: orderId.data }, select: { id: true, buyerId: true, status: true } }),
  );
  if (!order || order.buyerId !== user.id) return fail("NOT_FOUND");
  if (order.status !== "DELIVERED") return fail("NOT_DELIVERED_YET");
  await safeDb(() => prisma.supplierOrder.update({ where: { id: order.id }, data: { status: "RECEIPT_CONFIRMED" } }));
  const full = await safeDb(() => prisma.supplierOrder.findUnique({ where: { id: order.id }, select: { requestId: true } }));
  if (full) {
    await safeDb(() => prisma.materialRequest.update({ where: { id: full.requestId }, data: { status: "RECEIVED" } }));
  }
  await audit({ action: "CONFIRM", entity: "SupplierOrderReceipt", entityId: order.id, actorId: user.id });
  revalidatePath("/app/tools");
  return { ok: true, message: "Receipt confirmed" };
}

export async function recordSupplierPaymentAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const orderId = z.string().cuid().safeParse(formData.get("orderId"));
  const amount = z.coerce.number().min(0.01).max(100_000_000).safeParse(formData.get("amountEtb"));
  const methodNote = z.string().min(2).max(200).safeParse(formData.get("methodNote"));
  if (!orderId.success || !amount.success || !methodNote.success) return fail("INVALID_INPUT");
  const order = await safeDb(() =>
    prisma.supplierOrder.findUnique({ where: { id: orderId.data }, select: { id: true, buyerId: true, supplierId: true } }),
  );
  if (!order) return fail("NOT_FOUND");
  const buyerSide = order.buyerId === user.id;
  const supplierSide = !!(await supplierAccess(order.supplierId, user.id));
  if (!buyerSide && !supplierSide) return fail("FORBIDDEN");
  if (buyerSide) {
    await safeDb(() =>
      prisma.supplierPaymentRecord.create({
        data: { orderId: order.id, amountEtb: amount.data, methodNote: methodNote.data, status: "RECORDED_BY_BUYER", recordedById: user.id },
      }),
    );
  } else {
    // Supplier confirms an existing buyer record (two-sided acknowledgment)
    const recordId = z.string().cuid().safeParse(formData.get("recordId"));
    if (!recordId.success) return fail("INVALID_INPUT");
    await safeDb(() =>
      prisma.supplierPaymentRecord.updateMany({
        where: { id: recordId.data, orderId: order.id, status: "RECORDED_BY_BUYER" },
        data: { status: "CONFIRMED_BY_SUPPLIER", confirmedById: user.id },
      }),
    );
  }
  await audit({ action: "FEE", entity: "SupplierPaymentRecord", entityId: order.id, actorId: user.id, after: { amountEtb: amount.data, buyerSide } });
  revalidatePath("/app/tools");
  revalidatePath("/app/supplier");
  return { ok: true, message: buyerSide ? "Payment recorded — the supplier must confirm it" : "Payment confirmed" };
}

/* ------------------------------- Rentals -------------------------------- */

export async function requestRentalAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const limited = await dbRateLimit(`th:rental:${user.id}`, 20, 3600_000);
  if (!limited.ok) return fail("RATE_LIMITED");
  const schema = z.object({
    itemId: z.string().cuid(),
    startAt: z.string().min(4),
    endAt: z.string().min(4),
    qty: z.coerce.number().int().min(1).max(100),
    depositNote: z.string().max(300).optional().or(z.literal("")),
  });
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  if (new Date(parsed.data.endAt) <= new Date(parsed.data.startAt)) return fail("BAD_DATES");

  const item = await safeDb(() =>
    prisma.catalogItem.findUnique({ where: { id: parsed.data.itemId }, select: { id: true, supplierId: true, kind: true, available: true } }),
  );
  if (!item || item.kind !== "TOOL_RENTAL" || !item.available) return fail("NOT_AVAILABLE");

  const created = await safeDb(() =>
    prisma.rentalBooking.create({
      data: {
        supplierId: item.supplierId,
        itemId: item.id,
        renterId: user.id,
        startAt: new Date(parsed.data.startAt),
        endAt: new Date(parsed.data.endAt),
        qty: parsed.data.qty,
        depositNote: parsed.data.depositNote || null,
      },
      select: { id: true },
    }),
  );
  if (!created) return fail("CREATE_FAILED");
  await audit({ action: "CREATE", entity: "RentalBooking", entityId: created.id, actorId: user.id });
  revalidatePath("/app/tools");
  return { ok: true, message: "Rental requested — the supplier will confirm availability", id: created.id };
}

const checklistSchema = z.array(z.object({ item: z.string().max(120), ok: z.boolean(), note: z.string().max(200).optional() })).max(30);

export async function rentalHandoverAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const bookingId = z.string().cuid().safeParse(formData.get("bookingId"));
  const stage = z.enum(["PICKED_UP", "RETURNED", "CONFIRMED", "DISPUTED"]).safeParse(formData.get("stage"));
  const checklistRaw = formData.get("checklist")?.toString() ?? "[]";
  const photos = formData.get("photos")?.toString().slice(0, 2000) || null;
  if (!bookingId.success || !stage.success) return fail("INVALID_INPUT");

  const booking = await safeDb(() =>
    prisma.rentalBooking.findUnique({ where: { id: bookingId.data }, select: { id: true, supplierId: true, renterId: true, status: true } }),
  );
  if (!booking) return fail("NOT_FOUND");
  const supplierSide = !!(await supplierAccess(booking.supplierId, user.id));
  const renterSide = booking.renterId === user.id;
  if (!supplierSide && !renterSide) return fail("FORBIDDEN");

  let checklist: unknown = [];
  try {
    checklist = checklistSchema.parse(JSON.parse(checklistRaw));
  } catch {
    checklist = [];
  }

  if (stage.data === "CONFIRMED" && !supplierSide) return fail("FORBIDDEN");
  if (stage.data === "PICKED_UP") {
    await safeDb(() =>
      prisma.rentalBooking.update({
        where: { id: booking.id },
        data: { status: "PICKED_UP", conditionOut: JSON.stringify(checklist), photosOut: photos },
      }),
    );
  } else if (stage.data === "RETURNED" && renterSide) {
    await safeDb(() =>
      prisma.rentalBooking.update({
        where: { id: booking.id },
        data: { status: "RETURNED", conditionIn: JSON.stringify(checklist), photosIn: photos },
      }),
    );
  } else if (stage.data === "DISPUTED") {
    await safeDb(() => prisma.rentalBooking.update({ where: { id: booking.id }, data: { status: "DISPUTED" } }));
  } else if (stage.data === "CONFIRMED") {
    await safeDb(() => prisma.rentalBooking.update({ where: { id: booking.id }, data: { status: "RETURNED" } }));
  }
  await audit({ action: "TRANSITION", entity: "RentalBooking", entityId: booking.id, actorId: user.id, before: booking.status, after: stage.data });
  revalidatePath("/app/supplier");
  revalidatePath("/app/tools");
  return { ok: true, message: "Updated" };
}

/* ------------------------------- Reviews -------------------------------- */

export async function reviewSupplierAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const limited = await dbRateLimit(`th:review:${user.id}`, 10, 3600_000);
  if (!limited.ok) return fail("RATE_LIMITED");
  const schema = z.object({
    supplierId: z.string().cuid(),
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().max(600).optional().or(z.literal("")),
  });
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  const created = await safeDb(() =>
    prisma.supplierReview.create({
      data: { supplierId: parsed.data.supplierId, authorId: user.id, rating: parsed.data.rating, comment: parsed.data.comment || null },
      select: { id: true },
    }),
  );
  if (!created) return fail("CREATE_FAILED");
  await audit({ action: "CREATE", entity: "SupplierReview", entityId: created.id, actorId: user.id, after: { rating: parsed.data.rating } });
  revalidatePath("/tools");
  return { ok: true, message: "Review saved" };
}

/* ----------------------------- Admin + config ---------------------------- */

export async function getHubRevenueConfig(): Promise<HubRevenueConfig> {
  if (!isDbConfigured) return DEFAULT_HUB_REVENUE;
  const row = await safeDb(() => prisma.platformSetting.findUnique({ where: { key: hubRevenueConfigKey() } }));
  if (!row) return DEFAULT_HUB_REVENUE;
  try {
    return { ...DEFAULT_HUB_REVENUE, ...(JSON.parse(row.value) as Partial<HubRevenueConfig>) };
  } catch {
    return DEFAULT_HUB_REVENUE;
  }
}

export async function setHubRevenueConfigAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!can(user.role, "admin.settings" as Permission)) return fail("FORBIDDEN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const schema = z.object({
    quoteRequestFeeEtb: z.coerce.number().min(0).max(10_000),
    orderCommissionPct: z.coerce.number().min(0).max(20),
    promotedWeekFeeEtb: z.coerce.number().min(0).max(100_000),
  });
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  const before = await getHubRevenueConfig();
  await safeDb(() =>
    prisma.platformSetting.upsert({
      where: { key: hubRevenueConfigKey() },
      create: { key: hubRevenueConfigKey(), value: JSON.stringify(parsed.data) },
      update: { value: JSON.stringify(parsed.data) },
    }),
  );
  await audit({ action: "FEE", entity: "HubRevenueConfig", actorId: user.id, before, after: parsed.data });
  revalidatePath("/admin/tools");
  return { ok: true, message: "Saved" };
}

const supplierAdminSchema = z.object({
  supplierId: z.string().cuid(),
  status: z.enum(["PENDING", "ACTIVE", "SUSPENDED"]),
  verifiedBadge: z.enum(["NONE", "BASIC", "VERIFIED"]),
});

export async function adminUpdateSupplierAction(_prev: HubState, formData: FormData): Promise<HubState> {
  const user = await getSessionUser();
  if (!user) return fail("NOT_LOGGED_IN");
  if (!can(user.role, "admin.verify" as Permission)) return fail("FORBIDDEN");
  if (!isDbConfigured) return fail("DB_UNAVAILABLE");
  const parsed = supplierAdminSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("INVALID_INPUT");
  const before = await safeDb(() =>
    prisma.supplier.findUnique({ where: { id: parsed.data.supplierId }, select: { status: true, verifiedBadge: true } }),
  );
  await safeDb(() =>
    prisma.supplier.update({
      where: { id: parsed.data.supplierId },
      data: { status: parsed.data.status, verifiedBadge: parsed.data.verifiedBadge },
    }),
  );
  await audit({
    action: "VERIFY",
    entity: "Supplier",
    entityId: parsed.data.supplierId,
    actorId: user.id,
    before: before ?? undefined,
    after: { status: parsed.data.status, verifiedBadge: parsed.data.verifiedBadge },
  });
  revalidatePath("/admin/tools");
  revalidatePath("/tools");
  return { ok: true, message: "Updated" };
}
