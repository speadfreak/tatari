"use client";

import * as React from "react";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/lib/i18n";
import { Button } from "@/components/ui/primitives";
import { toggleAvailabilityAction } from "@/actions/quick-jobs";
import { haptic } from "@/lib/haptics";

/**
 * "I'm available now" — one tap, auto-expires (2h default) so stale
 * availability never ghosts employers. Honest status always visible.
 */
export function AvailabilityToggle({ availableUntil }: { availableUntil: string | null }) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const active = availableUntil ? new Date(availableUntil).getTime() > Date.now() : false;
  const hoursLeft = active && availableUntil ? Math.max(1, Math.ceil((new Date(availableUntil).getTime() - Date.now()) / 3600_000)) : 0;

  const toggle = () => {
    haptic("tap");
    startTransition(async () => {
      await toggleAvailabilityAction(!active, 2);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface/70 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">{t("quickJobs.availability.title")}</p>
          <p className="text-xs text-muted">
            {active ? t("quickJobs.availability.until").replace("{h}", String(hoursLeft)) : t("quickJobs.availability.off")}
          </p>
        </div>
        <Button
          type="button"
          onClick={toggle}
          disabled={pending}
          variant={active ? "outline" : "gold"}
          className={active ? "border-gold text-gold" : ""}
          aria-pressed={active}
        >
          {pending ? t("common.saving") : active ? t("quickJobs.availability.stop") : t("quickJobs.availability.start")}
        </Button>
      </div>
      <p className="text-[11px] text-muted">{t("quickJobs.availability.expiryNote")}</p>
    </div>
  );
}

/** Live countdown for a claim window — honest expiry, no fake urgency. */
export function Countdown({ until, expiredLabel = "—" }: { until: string; expiredLabel?: string }) {
  const [left, setLeft] = React.useState(() => new Date(until).getTime() - Date.now());
  React.useEffect(() => {
    const id = window.setInterval(() => setLeft(new Date(until).getTime() - Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [until]);
  if (left <= 0) return <span className="text-xs font-semibold text-muted">{expiredLabel}</span>;
  const m = Math.floor(left / 60_000);
  const s = Math.floor((left % 60_000) / 1000);
  return (
    <span className={`text-xs font-bold tabular-nums ${m < 2 ? "text-red" : "text-gold"}`}>
      {String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
    </span>
  );
}
