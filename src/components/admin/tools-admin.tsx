"use client";

import { useState, useTransition } from "react";
import { adminUpdateSupplierAction, setHubRevenueConfigAction, type HubState } from "@/actions/tools-hub";
import { Input, Label } from "@/components/ui/primitives";
import type { HubRevenueConfig } from "@/lib/tools-hub/pricing";

function Msg({ res }: { res: HubState }) {
  if (res?.error) return <p className="mt-2 text-sm text-red">{res.error.replaceAll("_", " ").toLowerCase()}</p>;
  if (res?.message) return <p className="mt-2 text-sm text-green">{res.message}</p>;
  return null;
}

export function SupplierAdminActions({ supplierId, status, verifiedBadge }: { supplierId: string; status: string; verifiedBadge: string }) {
  const [nextStatus, setNextStatus] = useState(status);
  const [nextBadge, setNextBadge] = useState(verifiedBadge);
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();

  return (
    <form
      action={(fd) => start(async () => setRes(await adminUpdateSupplierAction(null as never, fd)))}
      className="mt-3 flex flex-wrap items-end gap-2"
    >
      <input type="hidden" name="supplierId" value={supplierId} />
      <div className="w-40">
        <Label htmlFor={`st-${supplierId}`}>Status</Label>
        <select
          id={`st-${supplierId}`}
          name="status"
          value={nextStatus}
          onChange={(e) => setNextStatus(e.target.value)}
          className="h-9 w-full rounded-xl border border-black/10 bg-transparent px-3 text-sm"
        >
          {["PENDING", "ACTIVE", "SUSPENDED"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="w-40">
        <Label htmlFor={`bd-${supplierId}`}>Badge</Label>
        <select
          id={`bd-${supplierId}`}
          name="verifiedBadge"
          value={nextBadge}
          onChange={(e) => setNextBadge(e.target.value)}
          className="h-9 w-full rounded-xl border border-black/10 bg-transparent px-3 text-sm"
        >
          {["NONE", "BASIC", "VERIFIED"].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
      <button type="submit" disabled={pending} className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
        Save
      </button>
      <Msg res={res} />
    </form>
  );
}

export function HubRevenueForm({ initial }: { initial: HubRevenueConfig }) {
  const [res, setRes] = useState<HubState>(null);
  const [pending, start] = useTransition();
  return (
    <form action={(fd) => start(async () => setRes(await setHubRevenueConfigAction(null as never, fd)))} className="mt-4 grid gap-3 sm:grid-cols-3">
      <div>
        <Label htmlFor="hrf-quote">Quote request fee (ETB)</Label>
        <Input id="hrf-quote" name="quoteRequestFeeEtb" type="number" min="0" step="1" defaultValue={initial.quoteRequestFeeEtb} />
      </div>
      <div>
        <Label htmlFor="hrf-comm">Order commission (%)</Label>
        <Input id="hrf-comm" name="orderCommissionPct" type="number" min="0" max="20" step="0.5" defaultValue={initial.orderCommissionPct} />
      </div>
      <div>
        <Label htmlFor="hrf-promo">Promoted slot fee (ETB/week)</Label>
        <Input id="hrf-promo" name="promotedWeekFeeEtb" type="number" min="0" step="1" defaultValue={initial.promotedWeekFeeEtb} />
      </div>
      <div className="sm:col-span-3">
        <button type="submit" disabled={pending} className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
          Save fee configuration
        </button>
        <Msg res={res} />
      </div>
    </form>
  );
}
