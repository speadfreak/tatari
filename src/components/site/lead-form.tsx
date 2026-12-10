"use client";

import * as React from "react";
import { useActionState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useT } from "@/lib/i18n";
import { submitLeadAction, type LeadState } from "@/actions/leads";
import { Button, Input, Label, Textarea, Select } from "@/components/ui/primitives";

/** Shared lead capture form: contact, partner/investor, demo, support, report. */
export function LeadForm({
  type,
  showOrganization = false,
  typeOptions,
}: {
  type: "CONTACT" | "PARTNER" | "DEMO" | "SUPPORT" | "REPORT";
  showOrganization?: boolean;
  typeOptions?: { value: string; label: string }[];
}) {
  const t = useT();
  const [state, action, pending] = useActionState<LeadState, FormData>(submitLeadAction, null);

  if (state?.ok) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-green/40 bg-green-soft p-8 text-center">
        <CheckCircle2 className="size-10 text-green" aria-hidden="true" />
        <p className="font-semibold">Thank you — your message was saved.</p>
        <p className="text-sm text-muted">It landed in our support inbox with an audit trail. A human will follow up.</p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      {typeOptions ? (
        <div>
          <Label htmlFor="leadType">{t("partners.formTitle")}</Label>
          <Select id="leadType" name="type" defaultValue={type}>
            {typeOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </Select>
        </div>
      ) : (
        <input type="hidden" name="type" value={type} />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="leadName">{t("common.name")}</Label>
          <Input id="leadName" name="name" required minLength={2} />
        </div>
        <div>
          <Label htmlFor="leadEmail">{t("common.email")}</Label>
          <Input id="leadEmail" name="email" type="email" required />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="leadPhone">{t("common.phone")} ({t("common.none")})</Label>
          <Input id="leadPhone" name="phone" type="tel" />
        </div>
        {showOrganization && (
          <div>
            <Label htmlFor="leadOrg">Organization</Label>
            <Input id="leadOrg" name="organization" />
          </div>
        )}
      </div>
      <div>
        <Label htmlFor="leadMessage">{t("common.message")}</Label>
        <Textarea id="leadMessage" name="message" required minLength={10} />
      </div>
      {state?.error === "DB_UNCONFIGURED" && (
        <p className="rounded-xl border border-gold/30 bg-gold-soft p-3 text-xs text-ink/80">{t("common.dbSetup")}</p>
      )}
      {state?.error && state.error !== "DB_UNCONFIGURED" && (
        <p className="rounded-xl border border-red/40 bg-red-soft p-3 text-xs text-red">{t("common.error")}</p>
      )}
      <Button type="submit" disabled={pending} size="lg">
        {pending ? <Loader2 className="animate-spin" /> : null}
        {pending ? t("common.sending") : t("common.submit")}
      </Button>
    </form>
  );
}
