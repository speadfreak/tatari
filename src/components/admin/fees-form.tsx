"use client";

import * as React from "react";
import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import { useT } from "@/lib/i18n";
import { updateFeesAction, type AdminState } from "@/actions/admin";
import { Button, Input, Label } from "@/components/ui/primitives";

export function FeesForm({ current }: { current: number }) {
  const t = useT();
  const [state, action, pending] = useActionState<AdminState, FormData>(updateFeesAction, null);

  return (
    <form action={action} className="mt-3 flex flex-wrap items-end gap-3">
      <div className="w-40">
        <Label htmlFor="feePercent">{t("admin.settingFees")}</Label>
        <Input id="feePercent" name="serviceCommissionPercent" type="number" min={0} max={30} step="0.5" defaultValue={current} />
      </div>
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <Save />}
        {t("common.save")}
      </Button>
      {state?.ok && <span className="text-xs text-green">{t("admin.settingSaved")}</span>}
      {state?.error && <span className="text-xs text-red">{state.error === "INVALID" ? "Percent must be 0–30." : t("common.error")}</span>}
    </form>
  );
}
