"use client";

import * as React from "react";
import { useActionState } from "react";
import { Check, Loader2, X } from "lucide-react";
import { decideVerificationAction, type AdminState } from "@/actions/admin";

export function VerificationDecisionForm({ requestId }: { requestId: string }) {
  const [state, action, pending] = useActionState<AdminState, FormData>(decideVerificationAction, null);
  return (
    <form action={action} className="mt-3 flex flex-wrap gap-2">
      <input type="hidden" name="requestId" value={requestId} />
      <button
        name="decision"
        value="approve"
        disabled={pending}
        className="inline-flex items-center gap-1.5 rounded-full bg-green px-4 py-2 text-xs font-semibold text-[#04120a]"
      >
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Approve
      </button>
      <button
        name="decision"
        value="reject"
        disabled={pending}
        className="inline-flex items-center gap-1.5 rounded-full border border-red/40 bg-red-soft px-4 py-2 text-xs font-semibold text-red"
      >
        <X className="size-3.5" /> Reject
      </button>
      {state?.error && <span className="text-xs text-red">{state.error}</span>}
      {state?.ok && <span className="text-xs text-green">Decision recorded.</span>}
    </form>
  );
}
