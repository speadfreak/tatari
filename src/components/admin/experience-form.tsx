"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { setExperienceSettingsAction, type AdminState } from "@/actions/admin";

/**
 * Experience settings form (Super Admin → Settings → Experience).
 *
 * A thin client wrapper around the server action: renders the server
 * component fields as children and shows the save outcome honestly —
 * "Saved" with what it means, or the exact refusal (missing credit /
 * license on the media slot, database down). The old version returned
 * void, so a refused save looked exactly like a successful one.
 */
export function ExperienceForm({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, formAction] = useActionState<AdminState, FormData>(
    setExperienceSettingsAction,
    null,
  );

  return (
    <form action={formAction} className="mt-4 grid gap-4 sm:grid-cols-2">
      {children}

      <div className="sm:col-span-2" aria-live="polite">
        {state?.ok && (
          <p className="flex items-start gap-2 rounded-xl border border-green/40 bg-green-soft px-4 py-3 text-sm text-green">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>Saved — the homepage picks it up on the next load.</span>
          </p>
        )}
        {state?.error && (
          <p className="flex items-start gap-2 rounded-xl border border-red/40 bg-red-soft px-4 py-3 text-sm text-red">
            <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {state.error}
          </p>
        )}
      </div>
    </form>
  );
}

/** Submit button with an honest pending state (server action in flight). */
export function ExperienceSubmit() {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className="inline-flex h-11 items-center gap-2 rounded-full bg-gold px-6 text-sm font-medium text-[#171105] hover:bg-gold-deep disabled:opacity-60"
    >
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {pending ? "Saving…" : "Save experience settings"}
    </button>
  );
}
