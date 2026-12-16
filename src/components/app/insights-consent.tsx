"use client";

import { useState, useTransition } from "react";
import { setInsightConsentAction } from "@/actions/insights";
import { Card } from "@/components/ui/primitives";
import { useT } from "@/lib/i18n";

export function ConsentToggle({ initial }: { initial: boolean }) {
  const t = useT();
  const [granted, setGranted] = useState(initial);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  function toggle(next: boolean) {
    const fd = new FormData();
    fd.set("granted", String(next));
    start(async () => {
      const res = await setInsightConsentAction(null as never, fd);
      if (!res?.error) setGranted(next);
      setMsg(res?.message ?? res?.error ?? null);
    });
  }

  return (
    <Card className="p-5">
      <h2 className="font-display text-lg font-semibold">{t("insights.consentTitle")}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{t("insights.consentBody")}</p>
      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => toggle(!granted)}
          className={`rounded-xl px-5 py-2 text-sm font-semibold disabled:opacity-50 ${granted ? "border border-black/15" : "bg-gold text-black"}`}
        >
          {pending ? t("common.saving") : granted ? t("insights.revokeConsent") : t("insights.grantConsent")}
        </button>
        <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${granted ? "bg-green-soft text-green" : "bg-black/5 text-muted"}`}>
          {granted ? t("insights.consentOn") : t("insights.consentOff")}
        </span>
      </div>
      {msg ? <p className="mt-2 text-sm text-muted">{msg}</p> : null}
    </Card>
  );
}
