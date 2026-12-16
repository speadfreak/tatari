"use client";

import { useState, useTransition } from "react";
import { createInsuranceReferralAction, type SafetyState } from "@/actions/safety";
import { Input, Label, Select } from "@/components/ui/primitives";
import { useT } from "@/lib/i18n";

export function ReferralForm({ partnerId, partnerName }: { partnerId: string; partnerName: string }) {
  const t = useT();
  const [consent, setConsent] = useState(false);
  const [note, setNote] = useState("");
  const [res, setRes] = useState<SafetyState>(null);
  const [pending, start] = useTransition();

  return (
    <form action={(fd) => start(async () => setRes(await createInsuranceReferralAction(null as never, fd)))} className="mt-3 grid gap-2">
      <input type="hidden" name="partnerId" value={partnerId} />
      <div>
        <Label htmlFor={`ref-kind-${partnerId}`}>{t("insurance.iAmA")}</Label>
        <Select id={`ref-kind-${partnerId}`} name="kind" defaultValue="WORKER">
          <option value="WORKER">{t("insurance.worker")}</option>
          <option value="EMPLOYER">{t("insurance.employer")}</option>
        </Select>
      </div>
      <Input aria-label={t("insurance.note")} name="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder={t("insurance.notePlaceholder")} />
      <label className="flex items-start gap-2 text-xs leading-relaxed text-muted">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
        {t("insurance.consentLine", { partner: partnerName })}
      </label>
      <input type="hidden" name="consent" value={consent ? "yes" : "no"} />
      <button type="submit" disabled={pending || !consent} className="w-fit rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
        {pending ? t("common.sending") : t("insurance.referMe")}
      </button>
      {res?.error ? <p className="text-sm text-red">{res.error.replaceAll("_", " ").toLowerCase()}</p> : null}
      {res?.message ? <p className="text-sm text-green">{res.message}</p> : null}
    </form>
  );
}
