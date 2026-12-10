"use client";

import * as React from "react";
import { useActionState } from "react";
import { Loader2, Star } from "lucide-react";
import { useT } from "@/lib/i18n";
import { reviewAction, type JobState } from "@/actions/jobs";
import { Button, Select, Textarea } from "@/components/ui/form-bits";

/** Review form — only reachable after a confirmed, completed transaction (enforced server-side too). */
export function ReviewForm({ targetId }: { targetId: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<JobState, FormData>(reviewAction, null);

  if (state?.ok) {
    return <p className="rounded-xl border border-green/40 bg-green-soft p-3 text-xs text-green">Review published — thank you.</p>;
  }
  return (
    <form action={action} className="mt-3 space-y-2.5 rounded-xl border border-line bg-surface-2 p-3">
      <input type="hidden" name="targetId" value={targetId} />
      <Select name="rating" defaultValue="5" aria-label="Rating" className="h-10">
        {[5, 4, 3, 2, 1].map((r) => (
          <option key={r} value={r}>{r} star{r > 1 ? "s" : ""}</option>
        ))}
      </Select>
      <Textarea name="comment" placeholder={t("customerApp.reviewPlaceholder")} className="min-h-[70px]" />
      {state?.error === "NO_TRANSACTION" && (
        <p className="text-xs text-red">Reviews are only possible after a confirmed, completed booking.</p>
      )}
      {state?.error && state.error !== "NO_TRANSACTION" && <p className="text-xs text-red">{t("common.error")}</p>}
      <Button size="sm" type="submit" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <Star />}
        {t("customerApp.leaveReview")}
      </Button>
    </form>
  );
}
