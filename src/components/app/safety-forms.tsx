"use client";

import { useState, useTransition } from "react";
import { reportIncidentAction, type SafetyState } from "@/actions/safety";
import { Card, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { useT } from "@/lib/i18n";

function Msg({ res }: { res: SafetyState }) {
  if (res?.error) return <p className="mt-2 text-sm text-red">{res.error.replaceAll("_", " ").toLowerCase()}</p>;
  if (res?.message) return <p className="mt-2 text-sm text-green">{res.message}</p>;
  return null;
}

export function IncidentForm({ projects }: { projects: { id: string; name: string }[] }) {
  const t = useT();
  const [res, setRes] = useState<SafetyState>(null);
  const [pending, start] = useTransition();
  const [showForm, setShowForm] = useState(false);

  if (!showForm) {
    return (
      <button type="button" onClick={() => setShowForm(true)} className="mt-4 rounded-xl bg-red px-5 py-2 text-sm font-semibold text-white">
        {t("safety.reportIncidentTitle")}
      </button>
    );
  }

  return (
    <form
      className="mt-4 grid gap-3 sm:grid-cols-2"
      action={(fd) => start(async () => setRes(await reportIncidentAction(null as never, fd)))}
    >
      <div className="sm:col-span-2">
        <Label htmlFor="inc-site">{t("safety.siteNote")}</Label>
        <Input id="inc-site" name="siteNote" required maxLength={300} placeholder={t("safety.siteNotePlaceholder")} />
      </div>
      <div>
        <Label htmlFor="inc-occ">{t("safety.occurredAt")}</Label>
        <Input id="inc-occ" name="occurredAt" type="datetime-local" required />
      </div>
      <div>
        <Label htmlFor="inc-sev">{t("safety.severity")}</Label>
        <Select id="inc-sev" name="severity" defaultValue="MEDIUM">
          {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </div>
      <div>
        <Label htmlFor="inc-cat">{t("safety.category")}</Label>
        <Select id="inc-cat" name="category" defaultValue="OTHER">
          {["FALL", "STRUCK_BY", "ELECTRICAL", "EQUIPMENT", "OTHER"].map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
      </div>
      <div>
        <Label htmlFor="inc-proj">{t("safety.linkProject")}</Label>
        <Select id="inc-proj" name="projectId" defaultValue="">
          <option value="">—</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="inc-desc">{t("safety.description")}</Label>
        <Textarea id="inc-desc" name="description" rows={4} required maxLength={2000} />
      </div>
      <div>
        <Label htmlFor="inc-inj">{t("safety.injuredNote")}</Label>
        <Input id="inc-inj" name="injuredNote" maxLength={300} />
      </div>
      <div>
        <Label htmlFor="inc-wit">{t("safety.witnessesNote")}</Label>
        <Input id="inc-wit" name="witnessesNote" maxLength={300} />
      </div>
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="rounded-xl bg-red px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
          {pending ? t("common.sending") : t("safety.submitIncident")}
        </button>
        <Msg res={res} />
      </div>
    </form>
  );
}

export function IncidentList({
  incidents,
  labels,
}: {
  incidents: { id: string; siteNote: string; severity: string; category: string; status: string; occurredAt: Date | string; description: string; resolutionNote: string | null }[];
  labels: { open: string; underReview: string; resolved: string };
}) {
  const t = useT();
  if (incidents.length === 0) return <p className="text-sm text-muted">{t("safety.noIncidents")}</p>;
  return (
    <div className="grid gap-3">
      {incidents.map((i) => (
        <Card key={i.id} className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              {i.category.replaceAll("_", " ")} · {i.siteNote}
            </p>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${
                  ["HIGH", "CRITICAL"].includes(i.severity) ? "bg-red-soft text-red" : "bg-black/5 text-muted"
                }`}
              >
                {i.severity}
              </span>
              <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-bold uppercase text-muted">
                {i.status === "OPEN" ? labels.open : i.status === "UNDER_REVIEW" ? labels.underReview : labels.resolved}
              </span>
            </div>
          </div>
          <p className="mt-1 text-xs text-muted">{new Date(i.occurredAt).toLocaleString()}</p>
          <p className="mt-2 text-sm leading-relaxed">{i.description}</p>
          {i.resolutionNote ? <p className="mt-2 rounded-lg bg-green-soft px-3 py-2 text-xs">{i.resolutionNote}</p> : null}
        </Card>
      ))}
    </div>
  );
}
