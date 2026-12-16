"use client";

/**
 * Super Admin editor for the seven section taglines (EN + AM per audience).
 * Rows are fixed (Quick Jobs, Workers, Employers, Customers, Verified,
 * Agents, Investors); leaving both fields of a row empty keeps its current
 * value. The server action refuses one-sided saves — bilingual parity is
 * structural, not cosmetic.
 */

import { useActionState } from "react";
import { setSectionTaglinesAction, type AdminState } from "@/actions/admin";
import { SECTION_TAGLINE_KEYS, type SectionTagline } from "@/lib/slogans";

const LABELS: Record<string, string> = {
  quickJobs: "Quick Jobs",
  workers: "Workers",
  employers: "Employers",
  customers: "Customers",
  verified: "Tatari Verified",
  agents: "Agents",
  investors: "Investors & Partners",
};

export function SectionTaglinesForm({ initial }: { initial: Record<string, SectionTagline> }) {
  const [state, formAction, pending] = useActionState<AdminState, FormData>(
    setSectionTaglinesAction,
    null,
  );

  return (
    <form action={formAction} className="mt-4 space-y-3">
      {SECTION_TAGLINE_KEYS.map((key) => (
        <div key={key} className="grid gap-2 rounded-xl bg-surface-2 p-3 sm:grid-cols-[140px_1fr_1fr] sm:items-end">
          <p className="text-sm font-medium">{LABELS[key]}</p>
          <label className="block">
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">English</span>
            <input
              name={`taglines_${key}_en`}
              defaultValue={initial[key]?.en ?? ""}
              placeholder={initial[key]?.en ?? "English tagline"}
              className="h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted">አማርኛ</span>
            <input
              name={`taglines_${key}_am`}
              defaultValue={initial[key]?.am ?? ""}
              placeholder={initial[key]?.am ?? "የአማርኛ መስመር"}
              className="font-ethiopic h-9 w-full rounded-lg border border-line bg-surface px-3 text-sm"
              lang="am"
            />
          </label>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="h-10 rounded-full bg-gold px-6 text-sm font-medium text-[#171105] hover:bg-gold-deep disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? "Saving…" : "Save section taglines"}
        </button>
        <span className="text-xs text-muted">
          Empty row = unchanged. Both languages required — one-sided saves are refused.
        </span>
      </div>

      {state?.error && <p className="text-xs text-red">{state.error}</p>}
      {state?.ok && <p className="text-xs text-green">Saved — heroes, metadata and cards update on the next request.</p>}
    </form>
  );
}
