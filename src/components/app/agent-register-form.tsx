"use client";

import * as React from "react";
import { useActionState } from "react";
import { Loader2, UserPlus } from "lucide-react";
import { useT } from "@/lib/i18n";
import { becomeAgentForWorkerAction, type ProfileState } from "@/actions/profile";
import { Button, Input, Label } from "@/components/ui/primitives";

export function AgentRegisterForm() {
  const t = useT();
  const [state, action, pending] = useActionState<ProfileState, FormData>(becomeAgentForWorkerAction, null);
  const err = state?.error
    ? state.error === "CONSENT_REQUIRED"
      ? ERROR_CONSENT
      : state.error === "DB_UNCONFIGURED"
        ? t("common.dbSetup")
        : t("common.error")
    : null;

  return (
    <form action={action} className="space-y-4">
      <div>
        <Label htmlFor="agentName">{t("auth.fullName")}</Label>
        <Input id="agentName" name="name" required minLength={2} />
      </div>
      <div>
        <Label htmlFor="agentPhone">{t("common.phone")}</Label>
        <Input id="agentPhone" name="phone" type="tel" placeholder="+251…" />
      </div>
      <label className="flex items-start gap-3 rounded-xl border border-line bg-surface/70 p-4">
        <input type="checkbox" name="consent" className="mt-0.5 size-4 accent-[var(--gold)]" required />
        <span className="text-xs leading-relaxed text-muted">
          CONSENT RECORD: the worker is present and agrees to be registered on Tatari by me. The worker has been informed that a Tatari Agent created this account and that I will not access it afterward without their permission. This consent is audit-logged with my agent identity.
        </span>
      </label>
      {state?.ok && (
        <p className="rounded-xl border border-green/40 bg-green-soft p-3 text-sm text-green">
          Worker registered. Hand over the Work Passport card — their profile strengthens as they verify.
        </p>
      )}
      {err && <p className="rounded-xl border border-red/40 bg-red-soft p-3 text-xs text-red">{err}</p>}
      <Button type="submit" disabled={pending} size="lg">
        {pending ? <Loader2 className="animate-spin" /> : <UserPlus />}
        Register worker
      </Button>
    </form>
  );
}

const ERROR_CONSENT = "Consent must be recorded — the worker must be present and agree.";
