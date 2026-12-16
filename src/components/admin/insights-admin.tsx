"use client";

import { useState, useTransition } from "react";
import { generateInsightSnapshotAction, publishInsightSnapshotAction, type InsightsState } from "@/actions/insights";
import { Input, Label } from "@/components/ui/primitives";

function Msg({ res }: { res: InsightsState }) {
  if (res?.error) return <p className="mt-2 text-sm text-red">{res.error.replaceAll("_", " ").toLowerCase()}</p>;
  if (res?.message) return <p className="mt-2 text-sm text-green">{res.message}</p>;
  return null;
}

export function GenerateSnapshotForm({ defaultK }: { defaultK: number }) {
  const [k, setK] = useState(String(defaultK));
  const [days, setDays] = useState("30");
  const [res, setRes] = useState<InsightsState>(null);
  const [pending, start] = useTransition();

  return (
    <form action={(fd) => start(async () => setRes(await generateInsightSnapshotAction(null as never, fd)))} className="mt-3 flex flex-wrap items-end gap-3">
      <div className="w-24">
        <Label htmlFor="gen-k">k</Label>
        <Input id="gen-k" name="k" type="number" min="3" max="20" value={k} onChange={(e) => setK(e.target.value)} />
      </div>
      <div className="w-32">
        <Label htmlFor="gen-days">Days back</Label>
        <Input id="gen-days" name="days" type="number" min="7" max="365" value={days} onChange={(e) => setDays(e.target.value)} />
      </div>
      <button type="submit" disabled={pending} className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
        {pending ? "Building…" : "Generate"}
      </button>
      <Msg res={res} />
    </form>
  );
}

export function PublishToggle({ id, published }: { id: string; published: boolean }) {
  const [res, setRes] = useState<InsightsState>(null);
  const [pending, start] = useTransition();
  return (
    <form action={(fd) => start(async () => setRes(await publishInsightSnapshotAction(null as never, fd)))} className="mt-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="publish" value={String(!published)} />
      <button type="submit" disabled={pending} className="rounded-xl border border-black/15 px-4 py-1.5 text-xs font-semibold disabled:opacity-50">
        {published ? "Unpublish" : "Publish"}
      </button>
      <Msg res={res} />
    </form>
  );
}
