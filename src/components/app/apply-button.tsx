"use client";

import * as React from "react";
import { useActionState } from "react";
import { Loader2, Send } from "lucide-react";
import { useT } from "@/lib/i18n";
import { applyToJobAction, type JobState } from "@/actions/jobs";
import { Button } from "@/components/ui/primitives";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

/** One-tap apply button with inline state. */
export function ApplyButton({ jobId, applied }: { jobId: string; applied?: boolean }) {
  const t = useT();
  const [state, action, pending] = useActionState<JobState, FormData>(applyToJobAction, null);
  const [done, setDone] = React.useState(applied ?? false);

  React.useEffect(() => {
    if (state?.ok) {
      setDone(true);
      haptic("success");
    } else if (state?.error) {
      haptic("warn");
    }
  }, [state]);

  if (done) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-green/40 bg-green-soft px-3 py-1.5 text-xs font-medium text-green">
        ✓ {t("common.applied")}
      </span>
    );
  }
  return (
    <form action={action} className="inline-flex" onSubmit={() => { setDone(true); haptic("tap"); }}>
      <input type="hidden" name="jobId" value={jobId} />
      <Button size="sm" type="submit" disabled={pending} className={cn(pending && "opacity-70")}>
        {pending ? <Loader2 className="animate-spin" /> : <Send className="size-3.5" />}
        {t("common.apply")}
      </Button>
    </form>
  );
}
