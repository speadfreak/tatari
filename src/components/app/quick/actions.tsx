"use client";

import * as React from "react";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  claimQuickJobAction, withdrawClaimAction, confirmClaimAction, declineClaimAction,
  enRouteAction, arriveAction, startWorkAction, completeJobAction,
  workerCancelAction, employerCancelAction, reportNoShowAction, unsafeReportAction,
  markPaymentPaidAction, confirmPaymentAction, extendWindowAction,
} from "@/actions/quick-jobs";
import { Button } from "@/components/ui/primitives";
import { useT } from "@/lib/i18n";
import { haptic } from "@/lib/haptics";
import type { QuickJobState } from "@/actions/quick-jobs";

type Status = string;

function useAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<QuickJobState>) => {
    haptic("tap");
    startTransition(async () => {
      await fn();
      router.refresh();
    });
  };
  return { pending, run };
}

const ERROR_KEYS: Record<string, string> = {
  WINDOW_CLOSED: "quickJobs.errors.windowClosed",
  NOT_CLAIMABLE: "quickJobs.errors.notClaimable",
  ALREADY_CLAIMED: "quickJobs.errors.alreadyClaimed",
  ALREADY_ON_JOB: "quickJobs.errors.alreadyOnJob",
  RELIABILITY_LIMIT: "quickJobs.errors.reliabilityLimit",
  OWN_JOB: "quickJobs.errors.ownJob",
  KILL_SWITCH: "quickJobs.errors.paused",
  VERIFICATION_REQUIRED: "quickJobs.errors.verificationRequired",
  VERIFICATION_RECOMMENDED_HIGH_PAY: "quickJobs.errors.verificationHighPay",
  SUSPICIOUS_CONTENT: "quickJobs.errors.suspicious",
  INVALID_TRANSITION: "quickJobs.errors.invalidTransition",
  CLAIM_NOT_OPEN: "quickJobs.errors.claimNotOpen",
  EXTEND_LIMIT: "quickJobs.errors.extendLimit",
  INVALID: "quickJobs.errors.invalid",
  FORBIDDEN: "common.forbidden",
};

export function actionErrorT(code: string | undefined, t: (k: string) => string): string | null {
  if (!code) return null;
  const key = ERROR_KEYS[code];
  return key ? t(key) : code;
}

/** Worker-side claim + lifecycle buttons. */
export function WorkerJobActions({
  jobId, status, myClaimStatus, startOption,
}: { jobId: string; status: Status; myClaimStatus: Status | null; startOption: string }) {
  const t = useT();
  const { pending, run } = useAction();

  const canClaim = (status === "OPEN" || status === "CLAIMING") && !myClaimStatus;
  const claimed = myClaimStatus === "CLAIMED";
  const confirmed = myClaimStatus === "CONFIRMED";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canClaim && (
        <Button type="button" disabled={pending} onClick={() => run(() => claimQuickJobAction(jobId))}>
          {startOption === "NOW" ? t("quickJobs.claim.now") : t("quickJobs.claim.available")}
        </Button>
      )}
      {claimed && (
        <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => withdrawClaimAction(jobId))}>
          {t("quickJobs.claim.withdraw")}
        </Button>
      )}
      {confirmed && status === "CONFIRMED" && (
        <Button type="button" disabled={pending} onClick={() => run(() => enRouteAction(jobId))}>
          {t("quickJobs.life.enRoute")}
        </Button>
      )}
      {confirmed && (status === "EN_ROUTE" || status === "CONFIRMED") && (
        <Button type="button" disabled={pending || status === "CONFIRMED"} onClick={() => run(() => arriveAction(jobId))}>
          {t("quickJobs.life.arrived")}
        </Button>
      )}
      {status === "IN_PROGRESS" && (
        <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => confirmPaymentAction(jobId))}>
          {t("quickJobs.pay.confirmReceived")}
        </Button>
      )}
      {(confirmed || status === "ARRIVED" || status === "IN_PROGRESS") && (
        <>
          <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => workerCancelAction(jobId))}>
            {t("quickJobs.life.workerCancel")}
          </Button>
          <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => reportNoShowAction(jobId, "WORKER"))}>
            {t("quickJobs.life.noShowEmployer")}
          </Button>
        </>
      )}
      {(canClaim || claimed || confirmed) && (
        <Button type="button" variant="ghost" className="text-red" disabled={pending} onClick={() => run(() => unsafeReportAction(jobId))}>
          {t("quickJobs.life.unsafe")}
        </Button>
      )}
    </div>
  );
}

/** Employer-side claim review + lifecycle controls. */
export function EmployerJobActions({
  jobId, status, autoConfirm,
}: { jobId: string; status: Status; autoConfirm: boolean }) {
  const t = useT();
  const { pending, run } = useAction();
  const active = status === "OPEN" || status === "CLAIMING";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {active && (
        <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => extendWindowAction(jobId))}>
          {t("quickJobs.life.extend")}
        </Button>
      )}
      {active && (
        <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => employerCancelAction(jobId))}>
          {t("quickJobs.life.cancel")}
        </Button>
      )}
      {status === "IN_PROGRESS" && (
        <>
          <Button type="button" disabled={pending} onClick={() => run(() => completeJobAction(jobId))}>
            {t("quickJobs.life.complete")}
          </Button>
          <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => markPaymentPaidAction(jobId))}>
            {t("quickJobs.pay.markPaid")}
          </Button>
        </>
      )}
      {(status === "CONFIRMED" || status === "EN_ROUTE" || status === "ARRIVED") && (
        <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => reportNoShowAction(jobId, "EMPLOYER"))}>
          {t("quickJobs.life.noShowWorker")}
        </Button>
      )}
      {autoConfirm && <span className="rounded-full bg-gold-soft px-2.5 py-1 text-[11px] font-bold text-gold">{t("quickJobs.autoConfirm.badge")}</span>}
    </div>
  );
}

/** Claimant row actions for the employer (confirm / decline / ask). */
export function ClaimRowActions({ jobId, claimId, status }: { jobId: string; claimId: string; status: Status }) {
  const t = useT();
  const { pending, run } = useAction();
  if (status !== "CLAIMED") return null;
  return (
    <div className="flex gap-2">
      <Button type="button" size="sm" disabled={pending} onClick={() => run(() => confirmClaimAction(jobId, claimId))}>
        {t("quickJobs.claim.confirm")}
      </Button>
      <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => run(() => declineClaimAction(jobId, claimId))}>
        {t("quickJobs.claim.decline")}
      </Button>
    </div>
  );
}
