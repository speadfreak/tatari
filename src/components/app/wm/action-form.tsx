"use client";

import * as React from "react";
import { useActionState } from "react";
import { AlertCircle, Check, Loader2 } from "lucide-react";

/**
 * Generic stateful wrapper for Work Manager server actions.
 * Progressive-enhancement safe: renders a plain <form> so it also
 * works before hydration. Error codes map to honest, specific text.
 */

export type WmState = { error?: string; ok?: boolean; message?: string } | null;
type Action = (prev: WmState, formData: FormData) => Promise<WmState>;

/** Error-code -> short honest text (worker- and employer-facing). */
const ERROR_TEXT: Record<string, string> = {
  FORBIDDEN: "You don't have permission for that action.",
  INVALID: "Please check the fields — something is missing or invalid.",
  DB_ERROR: "Something went wrong on our side. Nothing was faked — try again.",
  RATE_LIMITED: "Too many attempts — wait a minute and try again.",
  ALREADY_CHECKED_IN: "You already checked in for today's shift.",
  NOT_CHECKED_IN: "No check-in record found for today.",
  NO_SHIFT: "No shift is scheduled for today yet — your foreman starts it.",
  NOT_ELIGIBLE: "Only people with a confirmed work history with you can be added.",
  PERIOD_APPROVED: "This period is already approved — create a new one.",
  NO_WAGE_RATE: "Set a wage rate first — Tatari never invents pay amounts.",
  NOT_APPROVED: "The entry must be approved by the employer first.",
  EMPLOYER_NOT_CONFIRMED: "The employer must confirm payment first.",
  WORKER_NOT_CONFIRMED: "The worker must confirm receipt first.",
  ALREADY_RECORDED: "This entry is already recorded as paid.",
  NO_HOURS: "No hours recorded for this worker in the period.",
  NO_DAYS: "No attended days recorded for this worker in the period.",
  NO_PIECES: "No piece counts recorded for this worker in the period.",
  DB_UNCONFIGURED: "Database not configured — records cannot be saved.",
  KILL_SWITCH: "This feature is temporarily paused by the administrator.",
};

export function ActionForm({
  action,
  children,
  className,
  successText,
  resetOnSuccess,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  successText?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState<WmState, FormData>(action, null);
  const ref = React.useRef<HTMLFormElement>(null);
  React.useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state?.error && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-red" role="alert">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {ERROR_TEXT[state.error] ?? state.error}
        </p>
      )}
      {state?.ok && successText && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-green" role="status">
          <Check className="size-3.5 shrink-0" aria-hidden="true" /> {successText}
          {state.message && Number.isFinite(Number(state.message)) ? ` (${state.message} entries)` : ""}
        </p>
      )}
      {pending && (
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted" aria-live="polite">
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> Working…
        </p>
      )}
    </form>
  );
}

/** Compact icon-less action button row for per-record actions (approve, mark). */
export function ActionButtonForm({
  action,
  hidden,
  label,
  className,
  confirmText,
}: {
  action: Action;
  hidden: Record<string, string>;
  label: string;
  className?: string;
  confirmText?: string;
}) {
  const [state, formAction] = useActionState<WmState, FormData>(action, null);
  return (
    <form
      action={formAction}
      className="inline"
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" className={className}>
        {state?.error ? state.error : label}
      </button>
    </form>
  );
}
