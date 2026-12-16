"use client";

import { useState, useTransition } from "react";
import { setLineChannelAction, clearLineOptOutAction, type LineState } from "@/actions/line";
import { useT } from "@/lib/i18n";

type ChannelCfg = { channel: string; enabled: boolean; connected: boolean; status: string };

export function ChannelKillSwitches({ configs }: { configs: ChannelCfg[] }) {
  const t = useT();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  function toggle(channel: string, enabled: boolean) {
    setMsg(null);
    start(async () => {
      const fd = new FormData();
      fd.set("channel", channel);
      fd.set("enabled", String(enabled));
      const res: LineState = await setLineChannelAction(null as never, fd);
      if (res?.error) setMsg(res.error);
    });
  }

  return (
    <div className="space-y-3">
      {configs.map((c) => (
        <div key={c.channel} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 p-4">
          <div className="min-w-0">
            <p className="font-semibold">
              {c.channel}
              {c.enabled ? (
                <span className="ml-2 rounded-full bg-green-soft px-2 py-0.5 text-[11px] font-bold uppercase text-green">enabled</span>
              ) : (
                <span className="ml-2 rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-bold uppercase text-muted">off</span>
              )}
            </p>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">{c.status}</p>
          </div>
          {!c.enabled ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => toggle(c.channel, true)}
              className="rounded-xl bg-gold px-4 py-1.5 text-sm font-semibold text-black disabled:opacity-50"
              title={c.connected ? undefined : "Only enableable once the provider is configured"}
            >
              {t("line.admin.enable")}
            </button>
          ) : (
            <button
              type="button"
              disabled={pending}
              onClick={() => toggle(c.channel, false)}
              className="rounded-xl border border-black/15 px-4 py-1.5 text-sm font-semibold disabled:opacity-50"
            >
              {t("line.admin.disable")}
            </button>
          )}
        </div>
      ))}
      {msg ? <p className="text-sm text-red">{msg}</p> : null}
    </div>
  );
}

export function OptOutRow({ id, address, reason }: { id: string; address: string; reason: string | null }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center justify-between gap-3 border-b border-black/5 py-2 last:border-0">
      <div className="min-w-0">
        <p className="truncate font-mono text-sm">{address}</p>
        <p className="text-xs text-muted">{reason ?? "—"}</p>
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          const fd = new FormData();
          fd.set("id", id);
          fd.set("address", address);
          start(async () => {
            await clearLineOptOutAction(null as never, fd);
          });
        }}
        className="rounded-lg border border-black/15 px-3 py-1 text-xs font-semibold disabled:opacity-50"
      >
        Clear
      </button>
    </div>
  );
}
