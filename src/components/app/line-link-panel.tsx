"use client";

import { useState, useTransition } from "react";
import { createLineLinkCodeAction } from "@/actions/line";
import { Card } from "@/components/ui/primitives";
import { useT } from "@/lib/i18n";

type Channel = "TELEGRAM" | "SMS";

export function LineLinkPanel() {
  const t = useT();
  const [telegramCode, setTelegramCode] = useState<string | null>(null);
  const [smsCode, setSmsCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function request(channel: Channel) {
    setError(null);
    start(async () => {
      const res = await createLineLinkCodeAction(channel);
      if (res?.error) setError(res.error);
      else if (res?.code) {
        if (channel === "TELEGRAM") setTelegramCode(res.code);
        else setSmsCode(res.code);
      }
    });
  }

  return (
    <Card>
      <h2 className="font-display text-lg font-semibold">{t("line.linkTitle")}</h2>
      <p className="mt-1 text-sm text-muted">{t("line.linkBody")}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-black/10 p-4">
          <p className="text-sm font-semibold">Telegram</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{t("line.linkTelegramHow")}</p>
          {telegramCode ? (
            <p className="mt-3 rounded-lg bg-black/[0.04] px-3 py-2 text-center font-mono text-xl tracking-widest">
              LINK {telegramCode}
            </p>
          ) : (
            <button
              type="button"
              disabled={pending}
              onClick={() => request("TELEGRAM")}
              className="mt-3 w-full rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
            >
              {pending ? t("common.sending") : t("line.getCode")}
            </button>
          )}
        </div>
        <div className="rounded-2xl border border-black/10 p-4">
          <p className="text-sm font-semibold">SMS / USSD</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{t("line.linkSmsHow")}</p>
          {smsCode ? (
            <p className="mt-3 rounded-lg bg-black/[0.04] px-3 py-2 text-center font-mono text-xl tracking-widest">
              LINK {smsCode}
            </p>
          ) : (
            <button
              type="button"
              disabled={pending}
              onClick={() => request("SMS")}
              className="mt-3 w-full rounded-xl border border-black/15 px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              {pending ? t("common.sending") : t("line.getCode")}
            </button>
          )}
        </div>
      </div>
      {error ? <p className="mt-3 text-sm text-red">{t("line.linkError")}</p> : null}
    </Card>
  );
}
