"use client";

/**
 * Super Admin editor for the rotating hero slogan list.
 * Add / remove / reorder rows, edit each word per language, toggle on/off.
 * Bilingual parity is enforced here AND server-side: saving is blocked
 * client-side when an English word lacks its Amharic pair (honest inline
 * error), and the server action refuses one-sided pairs again.
 * Change history is written to the audit log on every save.
 */

import * as React from "react";
import { useActionState } from "react";
import { setHeroSlogansAction, type AdminState } from "@/actions/admin";
import type { SloganItem } from "@/lib/slogans";

export function SlogansEditor({ initial }: { initial: SloganItem[] }) {
  const [rows, setRows] = React.useState<SloganItem[]>(initial);
  const [state, formAction, pending] = useActionState<AdminState, FormData>(
    setHeroSlogansAction,
    null,
  );

  const update = (i: number, patch: Partial<SloganItem>) =>
    setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const move = (i: number, dir: -1 | 1) =>
    setRows((rs) => {
      const j = i + dir;
      if (j < 0 || j >= rs.length) return rs;
      const next = [...rs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const remove = (i: number) =>
    setRows((rs) => (rs.length > 1 ? rs.filter((_, k) => k !== i) : rs));
  const add = () =>
    setRows((rs) => [...rs, { en: "", am: "", enabled: true }]);

  // Client-side parity check mirrors the server rule exactly.
  const parityIssue = rows.findIndex((r) => (r.en.trim() === "") !== (r.am.trim() === ""));
  const duplicateIssue = (() => {
    const seen = new Set<string>();
    for (const r of rows) {
      const k = r.en.trim().toLowerCase();
      if (k && seen.has(k)) return r.en.trim();
      if (k) seen.add(k);
    }
    return null;
  })();
  const blocked =
    pending ||
    rows.some((r) => r.en.trim() === "" || r.am.trim() === "") ||
    parityIssue >= 0 ||
    duplicateIssue !== null;

  return (
    <form action={formAction} className="mt-4">
      <input type="hidden" name="slogans" value={JSON.stringify(rows)} />
      <ul className="space-y-2">
        {rows.map((r, i) => (
          <li key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2 rounded-xl bg-surface-2 p-2">
            <label className="block">
              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">English</span>
              <input
                value={r.en}
                onChange={(e) => update(i, { en: e.target.value })}
                className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                aria-label={`Slogan ${i + 1} English word`}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">አማርኛ pair</span>
              <input
                value={r.am}
                onChange={(e) => update(i, { am: e.target.value })}
                className="font-ethiopic h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                aria-label={`Slogan ${i + 1} Amharic pair`}
                lang="am"
              />
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => update(i, { enabled: !r.enabled })}
                className={`rounded-full border px-2.5 py-1 text-xs ${r.enabled ? "border-green/50 text-green" : "border-line text-muted"}`}
                aria-pressed={r.enabled}
                title={r.enabled ? "Shown in rotation — click to turn off" : "Hidden from rotation — click to show"}
              >
                {r.enabled ? "on" : "off"}
              </button>
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0}
                className="rounded-lg border border-line px-2 py-1 text-xs text-muted disabled:opacity-30" title="Move up">↑</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1}
                className="rounded-lg border border-line px-2 py-1 text-xs text-muted disabled:opacity-30" title="Move down">↓</button>
              <button type="button" onClick={() => remove(i)} disabled={rows.length <= 1}
                className="rounded-lg border border-line px-2 py-1 text-xs text-red disabled:opacity-30" title="Remove">✕</button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={add}
          className="rounded-full border border-line px-4 py-2 text-xs text-muted hover:border-gold hover:text-gold">
          + Add word
        </button>
        <button
          type="submit"
          disabled={blocked}
          className="h-10 rounded-full bg-gold px-6 text-sm font-medium text-[#171105] hover:bg-gold-deep disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? "Saving…" : "Save slogans"}
        </button>
        <span className="text-xs text-muted">
          Order = rotation order. Every word needs its Amharic pair.
        </span>
      </div>

      {parityIssue >= 0 && (
        <p className="mt-2 text-xs text-red">
          Row {parityIssue + 1}: fill both languages — the site never shows a one-sided pair.
        </p>
      )}
      {duplicateIssue && (
        <p className="mt-2 text-xs text-red">"{duplicateIssue}" appears twice — remove one.</p>
      )}
      {state?.error && <p className="mt-2 text-xs text-red">{state.error}</p>}
      {state?.ok && <p className="mt-2 text-xs text-green">Saved — the hero rotates the new list immediately.</p>}
    </form>
  );
}
