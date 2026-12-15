"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Label } from "@/components/ui/primitives";
import { useT } from "@/lib/i18n";
import { saveQuickJobConfigAction, setUrgencyFeeAction, toggleQuickJobsKillSwitchAction, type AdminConfigState } from "@/actions/quick-jobs-admin";
import type { QuickJobConfig } from "@/lib/quick-jobs/config";
import type { UrgencyFeeConfig } from "@/lib/fees";

export function QuickJobConfigForm({ initial, canManage }: { initial: QuickJobConfig; canManage: boolean }) {
  const t = useT();
  const router = useRouter();
  const [state, formAction, pending] = useActionState<AdminConfigState, FormData>(saveQuickJobConfigAction, null);
  React.useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);

  return (
    <form action={formAction} className="mt-4 grid gap-3 sm:grid-cols-2">
      <Field name="windowNow" label="Claim window — NOW (min)" value={String(initial.claimWindows.NOW)} disabled={!canManage} />
      <Field name="windowToday" label="Claim window — TODAY (min)" value={String(initial.claimWindows.TODAY)} disabled={!canManage} />
      <Field name="windowTomorrow" label="Claim window — TOMORROW (min)" value={String(initial.claimWindows.TOMORROW)} disabled={!canManage} />
      <Field name="radiusSteps" label="Radius steps (km, comma-sep)" value={initial.radiusSteps.join(",")} disabled={!canManage} />
      <Field name="maxAutoExtends" label="Max auto-extends" value={String(initial.maxAutoExtends)} disabled={!canManage} />
      <Field name="postMinVerification" label="Min verification to post" value={String(initial.postMinVerification)} disabled={!canManage} />
      <Field name="highPayEtbThreshold" label="High-pay threshold (ETB)" value={String(initial.highPayEtbThreshold)} disabled={!canManage} />
      <Field name="alertBatchSize" label="Alert batch size" value={String(initial.alertBatchSize)} disabled={!canManage} />
      <Field name="maxAlertsPerWorkerPerDay" label="Max alerts / worker / day" value={String(initial.maxAlertsPerWorkerPerDay)} disabled={!canManage} />
      <Field name="wDistance" label="Weight: distance" value={String(initial.weights.distance)} disabled={!canManage} />
      <Field name="wSkillMatch" label="Weight: skill match" value={String(initial.weights.skillMatch)} disabled={!canManage} />
      <Field name="wVerification" label="Weight: verification" value={String(initial.weights.verification)} disabled={!canManage} />
      <Field name="wRating" label="Weight: rating" value={String(initial.weights.rating)} disabled={!canManage} />
      <Field name="wReliability" label="Weight: reliability" value={String(initial.weights.reliability)} disabled={!canManage} />
      <Field name="wFairness" label="Weight: fairness" value={String(initial.weights.fairness)} disabled={!canManage} />
      <Field name="quietFrom" label="Quiet hours from (Addis, 0-23)" value={String(initial.quietHours.from)} disabled={!canManage} />
      <Field name="quietTo" label="Quiet hours to" value={String(initial.quietHours.to)} disabled={!canManage} />
      <Field name="fairnessBoostDays" label="Fairness window (days)" value={String(initial.fairnessBoostDays)} disabled={!canManage} />
      {state?.error && <p className="text-sm text-red sm:col-span-2">{state.error}</p>}
      {state?.ok && <p className="text-sm text-green sm:col-span-2">Saved — change recorded in the audit log.</p>}
      {canManage && (
        <div className="sm:col-span-2">
          <Button type="submit" disabled={pending}>{pending ? t("common.saving") : t("common.submit")}</Button>
        </div>
      )}
    </form>
  );
}

export function UrgencyFeeForm({ initial, canManage }: { initial: UrgencyFeeConfig; canManage: boolean }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<AdminConfigState, FormData>(setUrgencyFeeAction, null);
  React.useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);
  return (
    <form action={formAction} className="mt-4 grid gap-3 sm:grid-cols-3">
      <label className="flex items-center gap-2 text-sm sm:col-span-3">
        <input type="checkbox" name="enabled" defaultChecked={initial.enabled} disabled={!canManage} className="accent-[#E8A317]" />
        Enabled (employer pays; workers never pay)
      </label>
      <Field name="flatEtb" label="Flat fee (ETB)" value={String(initial.flatEtb)} disabled={!canManage} />
      <Field name="percent" label="Percent of job value" value={String(initial.percent)} disabled={!canManage} />
      {state?.error && <p className="text-sm text-red sm:col-span-3">{state.error}</p>}
      {state?.ok && <p className="text-sm text-green sm:col-span-3">Saved — change recorded in the audit log.</p>}
      {canManage && <div><Button type="submit" disabled={pending} variant="outline">Save fee</Button></div>}
    </form>
  );
}

export function KillSwitch({ enabled }: { enabled: boolean }) {
  const [pending, start] = React.useTransition();
  const router = useRouter();
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-sm font-semibold">Quick Jobs kill switch</p>
        <p className="text-xs text-muted">{enabled ? "POSTING AND CLAIMING ARE PAUSED — visible to users." : "Live — posting and claiming allowed."}</p>
      </div>
      <Button
        type="button"
        variant={enabled ? "gold" : "danger"}
        disabled={pending}
        onClick={() =>
          start(async () => {
            await toggleQuickJobsKillSwitchAction(!enabled);
            router.refresh();
          })
        }
      >
        {enabled ? "Resume Quick Jobs" : "Pause Quick Jobs"}
      </Button>
    </div>
  );
}

function Field({ name, label, value, disabled }: { name: string; label: string; value: string; disabled?: boolean }) {
  return (
    <div>
      <Label htmlFor={`cfg-${name}`}>{label}</Label>
      <Input id={`cfg-${name}`} name={name} defaultValue={value} disabled={disabled} className="mt-1 w-full" inputMode="decimal" />
    </div>
  );
}
