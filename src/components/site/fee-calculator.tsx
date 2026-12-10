"use client";

import * as React from "react";
import { useT } from "@/lib/i18n";
import { Input, Label } from "@/components/ui/primitives";
import { computeFee } from "@/lib/fees";

export function FeeCalculator({ percent }: { percent: number }) {
  const t = useT();
  const [amount, setAmount] = React.useState("1000");
  const value = Number(amount) || 0;
  const fee = computeFee(value, percent);

  return (
    <div className="lattice-corner rounded-2xl border border-gold/30 bg-surface/80 p-6">
      <h3 className="font-display text-lg font-semibold">{t("pricing.calculatorTitle")}</h3>
      <p className="mt-1 text-xs text-muted">{t("pricing.calculatorNote")}</p>
      <div className="mt-5 max-w-xs">
        <Label htmlFor="feeAmount">{t("pricing.bookAmount")}</Label>
        <Input
          id="feeAmount"
          type="number"
          min={0}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          inputMode="numeric"
        />
      </div>
      <dl className="mt-5 grid gap-2 text-sm">
        <div className="flex justify-between rounded-lg bg-surface-2 px-4 py-2.5">
          <dt className="text-muted">{t("pricing.commissionLabel")} ({fee.percent}%)</dt>
          <dd className="font-semibold text-gold">{fee.fee.toLocaleString()} {t("common.etb")}</dd>
        </div>
        <div className="flex justify-between rounded-lg bg-surface-2 px-4 py-2.5">
          <dt className="text-muted">{t("pricing.proGets")}</dt>
          <dd className="font-semibold">{fee.net.toLocaleString()} {t("common.etb")}</dd>
        </div>
      </dl>
    </div>
  );
}
