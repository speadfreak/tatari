"use client";

import * as React from "react";
import { useActionState } from "react";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import { createContactRequest, type ContactState } from "@/actions/contact";
import { Button, Textarea } from "@/components/ui/primitives";
import { AlertTriangle, Check, Loader2, MessageSquare, Phone } from "lucide-react";

const ERROR_MESSAGES: Record<string, string> = {
  INVALID: "This request can't be completed right now.",
  RATE_LIMITED: "Too many requests. Please try again later.",
  POLICY_OFF: "This worker is not accepting contact requests.",
  NEEDS_BOOKING: "Their number becomes available after you have a confirmed booking with them.",
  DB_UNCONFIGURED: "The service is not connected yet. Please try again later.",
  DB_ERROR: "Something went wrong. Please try again.",
};

/**
 * Contact zone on a worker's public profile. The worker's phone number is
 * NEVER public — this either sends a request the worker must approve, or
 * (after a confirmed relationship) reveals the number to this signed-in
 * requester only.
 */
export function ContactRequestForm({
  workerId,
  kind,
  shared,
  pending,
  declined,
  alreadyAllowed,
  workerName,
}: {
  workerId: string;
  kind: "CALL" | "MESSAGE";
  shared: boolean;
  pending: boolean;
  declined: boolean;
  alreadyAllowed: boolean;
  workerName: string;
}) {
  const t = useT();
  const [state, action, pendingAction] = useActionState<ContactState, FormData>(createContactRequest, null);
  const busy = pendingAction;

  if (shared || state?.ok || alreadyAllowed) {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-green/40 bg-green-soft p-4 text-sm">
        <Check className="mt-0.5 size-4 shrink-0 text-green" aria-hidden="true" />
        <span>
          {t("contact.numberShared")}
          <strong className="mx-1">{workerName}</strong>
          {t("contact.numberSharedHint")}
        </span>
      </div>
    );
  }

  if (pending) {
    return (
      <div className="flex items-start gap-2 rounded-xl border border-gold/40 bg-gold-soft p-4 text-sm">
        <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-gold" aria-hidden="true" />
        <span>{t("contact.requestPending")}</span>
      </div>
    );
  }

  if (declined || state?.error === "POLICY_OFF") {
    return (
      <p className="flex items-start gap-2 rounded-xl border border-line bg-surface-2 p-4 text-sm text-muted">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {t("contact.notAccepting")}
      </p>
    );
  }

  return (
    <form action={action} className="space-y-3 rounded-xl border border-line bg-surface/70 p-4">
      <input type="hidden" name="workerId" value={workerId} />
      <input type="hidden" name="kind" value={kind} />
      <p className="flex items-center gap-2 text-sm font-semibold">
        {kind === "CALL" ? (
          <Phone className="size-4 text-gold" aria-hidden="true" />
        ) : (
          <MessageSquare className="size-4 text-gold" aria-hidden="true" />
        )}
        {kind === "CALL" ? t("contact.requestCallTitle") : t("contact.requestMessageTitle")}
      </p>
      <p className="text-xs text-muted">{t("contact.privacyNote")}</p>
      <Textarea
        name="message"
        rows={2}
        maxLength={500}
        placeholder={t("contact.messagePlaceholder")}
      />
      {state?.error && (
        <p className="flex items-start gap-2 text-xs text-red">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          {ERROR_MESSAGES[state.error] ?? t("common.error")}
        </p>
      )}
      <Button type="submit" disabled={busy} className="w-full sm:w-auto">
        {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {kind === "CALL" ? t("contact.requestCallCta") : t("contact.requestMessageCta")}
      </Button>
      <p className="text-[11px] text-muted">
        {t("contact.signInNote")}{" "}
        <Link href="/login?next=app" className="font-medium text-gold hover:underline">
          {t("common.login")}
        </Link>
      </p>
    </form>
  );
}
