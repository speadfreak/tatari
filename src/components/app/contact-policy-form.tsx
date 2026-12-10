"use client";

import * as React from "react";
import { useActionState } from "react";
import { useT } from "@/lib/i18n";
import { updateContactPolicy, type ContactState } from "@/actions/contact";
import { CONTACT_POLICIES } from "@/lib/contact-policy";
import { Button } from "@/components/ui/primitives";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Worker-controlled contact policy — default OFF. Saved to their profile. */
export function ContactPolicyForm({ current }: { current: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<ContactState, FormData>(updateContactPolicy, null);
  const [selected, setSelected] = React.useState(current);

  return (
    <form action={action} className="space-y-3">
      {CONTACT_POLICIES.map((p) => (
        <label
          key={p.value}
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
            selected === p.value ? "border-gold bg-gold-soft" : "border-line hover:border-gold/40",
          )}
        >
          <input
            type="radio"
            name="contactPolicy"
            value={p.value}
            checked={selected === p.value}
            onChange={() => setSelected(p.value)}
            className="mt-1 size-4 accent-[var(--gold)]"
          />
          <span>
            <span className="block text-sm font-semibold">{t(p.labelKey)}</span>
            <span className="mt-0.5 block text-xs text-muted">{t(p.hintKey)}</span>
          </span>
          {selected === p.value && <Check className="ms-auto mt-1 size-4 shrink-0 text-gold" aria-hidden="true" />}
        </label>
      ))}
      {state?.ok && (
        <p className="flex items-center gap-2 text-xs text-green">
          <Check className="size-3.5" aria-hidden="true" /> {t("contact.policySaved")}
        </p>
      )}
      {state?.error && (
        <p className="text-xs text-red">{t("common.error")}</p>
      )}
      <Button type="submit" disabled={pending} size="lg" className="w-full sm:w-auto">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {t("common.save")}
      </Button>
    </form>
  );
}
