"use client";

import { useState, useTransition } from "react";
import {
  registerSupplierAction,
  upsertCatalogItemAction,
  createMaterialRequestAction,
  sendRequestToSuppliersAction,
  submitQuoteAction,
  acceptQuoteAction,
  supplierOrderUpdateAction,
  buyerConfirmReceiptAction,
  recordSupplierPaymentAction,
  requestRentalAction,
  rentalHandoverAction,
  reviewSupplierAction,
  type HubState,
} from "@/actions/tools-hub";
import { Card, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { useT } from "@/lib/i18n";

function Msg({ res }: { res: HubState }) {
  if (res?.error) return <p className="mt-2 text-sm text-red">{res.error.replaceAll("_", " ").toLowerCase()}</p>;
  if (res?.message) return <p className="mt-2 text-sm text-green">{res.message}</p>;
  return null;
}

/* --------------------------- Supplier registration -------------------------- */

export function SupplierRegisterForm() {
  const t = useT();
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();
  return (
    <Card className="p-5">
      <h2 className="font-display text-lg font-bold">{t("tools.supplierRegisterTitle")}</h2>
      <p className="mt-1 text-xs text-muted">{t("tools.supplierRegisterNote")}</p>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2"
        action={(fd) => start(async () => setRes(await registerSupplierAction(null as never, fd)))}
      >
        <div className="sm:col-span-2">
          <Label htmlFor="sup-name">{t("tools.supplierName")}</Label>
          <Input id="sup-name" name="name" required maxLength={120} />
        </div>
        <div>
          <Label htmlFor="sup-kind">{t("tools.kind")}</Label>
          <Select id="sup-kind" name="kind" defaultValue="BOTH">
            <option value="TOOLS">{t("tools.kindTools")}</option>
            <option value="MATERIALS">{t("tools.kindMaterials")}</option>
            <option value="BOTH">{t("tools.kindBoth")}</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="sup-phone">{t("tools.phone")}</Label>
          <Input id="sup-phone" name="phone" maxLength={30} />
        </div>
        <div>
          <Label htmlFor="sup-city">{t("tools.city")}</Label>
          <Input id="sup-city" name="city" defaultValue="Addis Ababa" />
        </div>
        <div>
          <Label htmlFor="sup-subcities">{t("tools.subCities")}</Label>
          <Input id="sup-supcities" name="subCities" placeholder="Bole, Yeka, Kirkos" />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="sup-about">{t("tools.about")}</Label>
          <Textarea id="sup-about" name="aboutNote" rows={2} maxLength={1000} />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" disabled={pending} className="w-full rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50 sm:w-auto">
            {pending ? t("common.sending") : t("tools.registerCta")}
          </button>
          <Msg res={res} />
        </div>
      </form>
    </Card>
  );
}

/* ------------------------------ Catalog item form --------------------------- */

export function CatalogItemForm({ supplierId }: { supplierId: string }) {
  const t = useT();
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      action={(fd) => start(async () => setRes(await upsertCatalogItemAction(null as never, fd)))}
    >
      <input type="hidden" name="supplierId" value={supplierId} />
      <div>
        <Label htmlFor="ci-kind">{t("tools.kind")}</Label>
        <Select id="ci-kind" name="kind" defaultValue="MATERIAL">
          <option value="MATERIAL">{t("tools.kindMaterials")}</option>
          <option value="TOOL_RENTAL">{t("tools.kindTools")}</option>
        </Select>
      </div>
      <div>
        <Label htmlFor="ci-name">{t("tools.itemName")}</Label>
        <Input id="ci-name" name="name" required maxLength={120} />
      </div>
      <div>
        <Label htmlFor="ci-unit">{t("tools.unit")}</Label>
        <Select id="ci-unit" name="unit" defaultValue="PCS">
          {["DAY", "BAG", "PCS", "M2", "LITER", "OTHER"].map((u) => (
            <option key={u} value={u}>{u}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="ci-price">{t("tools.priceEtb")}</Label>
        <Input id="ci-price" name="priceEtb" type="number" min="0" step="0.01" placeholder={t("tools.pricePlaceholder")} />
      </div>
      <div>
        <Label htmlFor="ci-qty">{t("tools.qty")}</Label>
        <Input id="ci-qty" name="qtyTotal" type="number" min="1" />
      </div>
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
          {pending ? t("common.saving") : t("tools.addItem")}
        </button>
        <Msg res={res} />
      </div>
    </form>
  );
}

/* --------------------------- Material request builder ----------------------- */

type ItemRow = { name: string; qty: number; unit: string };

export function MaterialRequestForm({ projects }: { projects: { id: string; name: string }[] }) {
  const t = useT();
  const [rows, setRows] = useState<ItemRow[]>([{ name: "", qty: 1, unit: "PCS" }]);
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();

  function setRow(i: number, patch: Partial<ItemRow>) {
    setRows((r) => r.map((row, idx) => (idx === i ? { ...row, ...patch } : row)));
  }

  return (
    <Card className="p-5">
      <h2 className="font-display text-lg font-bold">{t("tools.newRequestTitle")}</h2>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2"
        action={(fd) => {
          fd.set("items", JSON.stringify(rows.filter((r) => r.name.trim())));
          start(async () => setRes(await createMaterialRequestAction(null as never, fd)));
        }}
      >
        <div className="sm:col-span-2">
          <Label htmlFor="rq-title">{t("tools.requestTitle")}</Label>
          <Input id="rq-title" name="title" required maxLength={120} />
        </div>
        <div>
          <Label htmlFor="rq-project">{t("tools.linkProject")}</Label>
          <Select id="rq-project" name="projectId" defaultValue="">
            <option value="">{t("tools.noProject")}</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="rq-subcity">{t("tools.deliverySubCity")}</Label>
          <Input id="rq-subcity" name="deliverySubCity" required maxLength={60} />
        </div>
        <div>
          <Label htmlFor="rq-needed">{t("tools.neededBy")}</Label>
          <Input id="rq-needed" name="neededBy" type="date" />
        </div>
        <div className="sm:col-span-2">
          <Label>{t("tools.items")}</Label>
          <div className="grid gap-2">
            {rows.map((row, i) => (
              <div key={i} className="flex gap-2">
                <Input aria-label={t("tools.itemName")} value={row.name} maxLength={120} onChange={(e) => setRow(i, { name: e.target.value })} className="flex-1" />
                <Input aria-label={t("tools.qty")} type="number" min="0.01" step="0.01" value={row.qty} onChange={(e) => setRow(i, { qty: Number(e.target.value) })} className="w-24" />
                <Select aria-label={t("tools.unit")} value={row.unit} onChange={(e) => setRow(i, { unit: e.target.value })} className="w-28">
                  {["BAG", "PCS", "M2", "LITER", "DAY", "OTHER"].map((u) => <option key={u} value={u}>{u}</option>)}
                </Select>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setRows((r) => [...r, { name: "", qty: 1, unit: "PCS" }])} className="mt-2 rounded-lg border border-black/15 px-3 py-1.5 text-xs font-semibold">
            + {t("tools.addRow")}
          </button>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="rq-note">{t("tools.note")}</Label>
          <Textarea id="rq-note" name="note" rows={2} maxLength={1000} />
        </div>
        <div className="sm:col-span-2">
          <button type="submit" disabled={pending} className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
            {pending ? t("common.saving") : t("tools.createDraft")}
          </button>
          <Msg res={res} />
        </div>
      </form>
    </Card>
  );
}

/* --------------------------- Send to suppliers ------------------------------ */

export function SendToSuppliersForm({ requestId, suppliers }: { requestId: string; suppliers: { id: string; name: string; subCities: string }[] }) {
  const t = useT();
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();
  return (
    <form action={(fd) => start(async () => setRes(await sendRequestToSuppliersAction(null as never, fd)))} className="mt-3">
      <input type="hidden" name="requestId" value={requestId} />
      <p className="text-xs font-semibold text-muted">{t("tools.pickSuppliers")}</p>
      <div className="mt-2 grid max-h-40 gap-1 overflow-y-auto">
        {suppliers.map((s) => (
          <label key={s.id} className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm hover:bg-black/[0.03]">
            <input type="checkbox" name="supplierIds" value={s.id} />
            <span className="font-medium">{s.name}</span>
            <span className="text-xs text-muted">{(() => {
              try { return (JSON.parse(s.subCities) as string[]).join(", "); } catch { return ""; }
            })()}</span>
          </label>
        ))}
      </div>
      <button type="submit" disabled={pending} className="mt-3 rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
        {pending ? t("common.sending") : t("tools.sendCta")}
      </button>
      <Msg res={res} />
    </form>
  );
}

/* ------------------------------ Quote compare ------------------------------- */

export type QuoteView = {
  id: string;
  supplierName: string;
  status: string;
  validUntil: string | null;
  note: string | null;
  lines: { name: string; qty: number; unit: string; unitPriceEtb: number | null }[];
  indicativeTotalEtb: number | null;
};

export function QuoteCompare({ quotes }: { quotes: QuoteView[] }) {
  const t = useT();
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();
  if (quotes.length === 0) {
    return <p className="text-sm text-muted">{t("tools.noQuotesYet")}</p>;
  }
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {quotes.map((q) => (
        <div key={q.id} className={`rounded-2xl border p-4 ${q.status === "ACCEPTED" ? "border-green/40" : "border-black/10"}`}>
          <p className="font-semibold">{q.supplierName}</p>
          <p className="text-xs uppercase tracking-wide text-muted">{q.status}</p>
          <table className="mt-3 w-full text-xs">
            <thead>
              <tr className="text-left text-muted">
                <th className="pb-1">{t("tools.itemName")}</th>
                <th className="pb-1">{t("tools.qty")}</th>
                <th className="pb-1 text-right">ETB</th>
              </tr>
            </thead>
            <tbody>
              {q.lines.map((l, i) => (
                <tr key={i} className="border-t border-black/5">
                  <td className="py-1">{l.name}</td>
                  <td className="py-1">{l.qty} {l.unit}</td>
                  <td className="py-1 text-right">{l.unitPriceEtb ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 border-t border-black/10 pt-2 text-sm font-semibold">
            {t("tools.indicativeTotal")}: {q.indicativeTotalEtb != null ? `${q.indicativeTotalEtb} ETB` : t("tools.contactSupplier")}
          </p>
          <p className="text-[11px] leading-relaxed text-muted">{t("tools.priceDisclaimer")}</p>
          {q.status === "RECEIVED" ? (
            <form action={(fd) => start(async () => setRes(await acceptQuoteAction(null as never, fd)))} className="mt-3">
              <input type="hidden" name="quoteId" value={q.id} />
              <button type="submit" disabled={pending} className="w-full rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
                {t("tools.acceptQuote")}
              </button>
            </form>
          ) : null}
        </div>
      ))}
      <Msg res={res} />
    </div>
  );
}

/* ------------------------------ Supplier quote form -------------------------- */

export function SubmitQuoteForm({ quoteId, items }: { quoteId: string; items: { name: string; qty: number; unit: string }[] }) {
  const t = useT();
  const [prices, setPrices] = useState<Record<number, string>>({});
  const [note, setNote] = useState("");
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="mt-3 grid gap-2"
      action={(fd) => {
        fd.set(
          "lines",
          JSON.stringify(items.map((it, i) => ({ ...it, unitPriceEtb: prices[i] === undefined || prices[i] === "" ? null : Number(prices[i]) }))),
        );
        fd.set("note", note);
        start(async () => setRes(await submitQuoteAction(null as never, fd)));
      }}
    >
      <input type="hidden" name="quoteId" value={quoteId} />
      {items.map((it, i) => (
        <div key={i} className="flex items-center gap-2 text-sm">
          <span className="flex-1">{it.name}</span>
          <span className="text-xs text-muted">{it.qty} {it.unit}</span>
          <Input
            aria-label={`${it.name} — ${t("tools.unitPrice")}`}
            type="number"
            min="0"
            step="0.01"
            value={prices[i] ?? ""}
            onChange={(e) => setPrices((p) => ({ ...p, [i]: e.target.value }))}
            className="w-28"
            placeholder="ETB"
          />
        </div>
      ))}
      <Input aria-label={t("tools.note")} placeholder={t("tools.supplierQuoteNote")} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
      <button type="submit" disabled={pending} className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
        {pending ? t("common.sending") : t("tools.submitQuote")}
      </button>
      <p className="text-[11px] leading-relaxed text-muted">{t("tools.quotePriceNote")}</p>
      <Msg res={res} />
    </form>
  );
}

/* -------------------------------- Order actions ------------------------------ */

export function OrderActions({ orderId, status, side }: { orderId: string; status: string; side: "supplier" | "buyer" }) {
  const t = useT();
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();

  if (side === "supplier") {
    if (["PLACED"].includes(status)) {
      return (
        <form action={(fd) => start(async () => setRes(await supplierOrderUpdateAction(null as never, fd)))} className="mt-2 flex gap-2">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="status" value="SUPPLIER_CONFIRMED" />
          <button type="submit" disabled={pending} className="rounded-xl bg-gold px-3 py-1.5 text-xs font-semibold text-black disabled:opacity-50">
            {t("tools.confirmOrder")}
          </button>
          <Msg res={res} />
        </form>
      );
    }
    if (["SUPPLIER_CONFIRMED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(status)) {
      const next = status === "SUPPLIER_CONFIRMED" ? "OUT_FOR_DELIVERY" : "DELIVERED";
      return (
        <form action={(fd) => start(async () => setRes(await supplierOrderUpdateAction(null as never, fd)))} className="mt-2 flex gap-2">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="status" value={next} />
          <button type="submit" disabled={pending} className="rounded-xl border border-black/15 px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
            {next === "OUT_FOR_DELIVERY" ? t("tools.markOut") : t("tools.markDelivered")}
          </button>
          <Msg res={res} />
        </form>
      );
    }
    return null;
  }

  // buyer side
  if (status === "DELIVERED") {
    return (
      <form action={(fd) => start(async () => setRes(await buyerConfirmReceiptAction(null as never, fd)))} className="mt-2">
        <input type="hidden" name="orderId" value={orderId} />
        <button type="submit" disabled={pending} className="rounded-xl bg-gold px-3 py-1.5 text-xs font-semibold text-black disabled:opacity-50">
          {t("tools.confirmReceipt")}
        </button>
        <Msg res={res} />
      </form>
    );
  }
  return null;
}

export function RecordPaymentForm({ orderId, role, records }: { orderId: string; role: "buyer" | "supplier"; records: { id: string; amountEtb: number; status: string }[] }) {
  const t = useT();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("");
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();

  return (
    <div className="mt-2 border-t border-black/5 pt-2">
      <p className="text-xs font-semibold">{t("tools.paymentsTitle")}</p>
      <p className="text-[11px] leading-relaxed text-muted">{t("tools.paymentsHonestNote")}</p>
      {(records ?? []).map((r) => (
        <p key={r.id} className="mt-1 text-xs">
          {r.amountEtb} ETB — <span className="font-semibold">{r.status === "CONFIRMED_BY_SUPPLIER" ? t("tools.paymentConfirmed") : t("tools.paymentAwaiting")}</span>
        </p>
      ))}
      {role === "buyer" ? (
        <form action={(fd) => start(async () => setRes(await recordSupplierPaymentAction(null as never, fd)))} className="mt-2 flex flex-wrap gap-2">
          <input type="hidden" name="orderId" value={orderId} />
          <Input aria-label={t("tools.amount")} value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min="0.01" step="0.01" placeholder="ETB" className="w-28" />
          <Input aria-label={t("tools.method")} value={method} onChange={(e) => setMethod(e.target.value)} placeholder={t("tools.methodPlaceholder")} maxLength={200} className="flex-1" />
          <button type="submit" disabled={pending} className="rounded-xl border border-black/15 px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
            {t("tools.recordPayment")}
          </button>
          <Msg res={res} />
        </form>
      ) : (
        <form action={(fd) => start(async () => setRes(await recordSupplierPaymentAction(null as never, fd)))} className="mt-2">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="methodNote" value="supplier confirmation" />
          {records?.some((r) => r.status === "RECORDED_BY_BUYER") ? (
            <>
              <input type="hidden" name="recordId" value={records.find((r) => r.status === "RECORDED_BY_BUYER")!.id} />
              <input type="hidden" name="amountEtb" value={records.find((r) => r.status === "RECORDED_BY_BUYER")!.amountEtb} />
              <button type="submit" disabled={pending} className="rounded-xl border border-black/15 px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
                {t("tools.confirmPayment")}
              </button>
            </>
          ) : (
            <p className="text-xs text-muted">{t("tools.noPaymentToConfirm")}</p>
          )}
          <Msg res={res} />
        </form>
      )}
    </div>
  );
}

/* --------------------------------- Rentals ---------------------------------- */

export function RentalRequestForm({ itemId }: { itemId: string }) {
  const t = useT();
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();
  return (
    <form action={(fd) => start(async () => setRes(await requestRentalAction(null as never, fd)))} className="mt-2 grid gap-2">
      <input type="hidden" name="itemId" value={itemId} />
      <div className="flex gap-2">
        <div className="flex-1">
          <Label htmlFor={`rs-${itemId}`}>{t("tools.rentStart")}</Label>
          <Input id={`rs-${itemId}`} name="startAt" type="date" required />
        </div>
        <div className="flex-1">
          <Label htmlFor={`re-${itemId}`}>{t("tools.rentEnd")}</Label>
          <Input id={`re-${itemId}`} name="endAt" type="date" required />
        </div>
        <div className="w-20">
          <Label htmlFor={`rq-${itemId}`}>{t("tools.qty")}</Label>
          <Input id={`rq-${itemId}`} name="qty" type="number" min="1" defaultValue="1" />
        </div>
      </div>
      <button type="submit" disabled={pending} className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
        {t("tools.requestRental")}
      </button>
      <Msg res={res} />
    </form>
  );
}

/* --------------------------------- Reviews ---------------------------------- */

export function SupplierReviewForm({ supplierId }: { supplierId: string }) {
  const t = useT();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();
  return (
    <form action={(fd) => start(async () => setRes(await reviewSupplierAction(null as never, fd)))} className="mt-2 grid gap-2">
      <input type="hidden" name="supplierId" value={supplierId} />
      <input type="hidden" name="rating" value={rating} />
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${n}`}
            onClick={() => setRating(n)}
            className={`text-lg ${n <= rating ? "text-gold" : "text-black/20"}`}
          >
            ★
          </button>
        ))}
      </div>
      <Input aria-label={t("tools.reviewComment")} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={600} placeholder={t("tools.reviewComment")} />
      <button type="submit" disabled={pending} className="w-fit rounded-xl border border-black/15 px-3 py-1.5 text-xs font-semibold disabled:opacity-50">
        {t("tools.submitReview")}
      </button>
      <Msg res={res} />
    </form>
  );
}

/* ---------------------------- Rental handover ------------------------------- */

export function RentalHandoverActions({ bookingId, status, side }: { bookingId: string; status: string; side: "supplier" | "renter" }) {
  const t = useT();
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();

  function act(stage: string) {
    const fd = new FormData();
    fd.set("bookingId", bookingId);
    fd.set("stage", stage);
    fd.set("checklist", JSON.stringify([{ item: "General condition agreed", ok: true }]));
    start(async () => setRes(await rentalHandoverAction(null as never, fd)));
  }

  const buttons: { stage: string; label: string }[] = [];
  if (side === "supplier" && status === "REQUESTED") buttons.push({ stage: "CONFIRMED", label: t("tools.confirmRental") });
  if (side === "supplier" && status === "CONFIRMED") buttons.push({ stage: "PICKED_UP", label: t("tools.markPickedUp") });
  if (side === "renter" && status === "PICKED_UP") buttons.push({ stage: "RETURNED", label: t("tools.markReturned") });
  if (side === "renter" && ["CONFIRMED", "PICKED_UP"].includes(status)) buttons.push({ stage: "DISPUTED", label: t("tools.reportProblem") });

  if (buttons.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {buttons.map((b) => (
        <button
          key={b.stage}
          type="button"
          disabled={pending}
          onClick={() => act(b.stage)}
          className={`rounded-xl px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${b.stage === "DISPUTED" ? "border border-red/40 text-red" : "bg-gold text-black"}`}
        >
          {b.label}
        </button>
      ))}
      <Msg res={res} />
    </div>
  );
}
