"use client";

import { useState, useTransition } from "react";
import { adminInsurancePartnerAction, adminReviewIncidentAction, adminToggleCourseAction, type SafetyState } from "@/actions/safety";
import { Card, Input, Label, Select, Textarea } from "@/components/ui/primitives";

function Msg({ res }: { res: SafetyState }) {
  if (res?.error) return <p className="mt-2 text-sm text-red">{res.error.replaceAll("_", " ").toLowerCase()}</p>;
  if (res?.message) return <p className="mt-2 text-sm text-green">{res.message}</p>;
  return null;
}

export function IncidentReviewRow({
  incident,
}: {
  incident: { id: string; siteNote: string; severity: string; category: string; status: string; occurredAt: Date; description: string; resolutionNote: string | null; reporter: { name: string } };
}) {
  const [status, setStatus] = useState(incident.status);
  const [note, setNote] = useState(incident.resolutionNote ?? "");
  const [res, setRes] = useState<SafetyState>(null);
  const [pending, start] = useTransition();

  return (
    <div className="rounded-2xl border border-black/10 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">
          {incident.category.replaceAll("_", " ")} · {incident.siteNote}
        </p>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${["HIGH", "CRITICAL"].includes(incident.severity) ? "bg-red-soft text-red" : "bg-black/5 text-muted"}`}>
          {incident.severity}
        </span>
      </div>
      <p className="mt-1 text-xs text-muted">
        {new Date(incident.occurredAt).toLocaleString()} · reported by {incident.reporter.name} · currently {incident.status}
      </p>
      <p className="mt-2 text-sm leading-relaxed">{incident.description}</p>
      <form action={(fd) => start(async () => setRes(await adminReviewIncidentAction(null as never, fd)))} className="mt-3 flex flex-wrap items-end gap-2">
        <input type="hidden" name="incidentId" value={incident.id} />
        <div className="w-44">
          <Label htmlFor={`st-${incident.id}`}>Status</Label>
          <select id={`st-${incident.id}`} name="status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 w-full rounded-xl border border-black/10 bg-transparent px-3 text-sm">
            {["OPEN", "UNDER_REVIEW", "RESOLVED"].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="min-w-56 flex-1">
          <Label htmlFor={`nt-${incident.id}`}>Resolution note</Label>
          <Input id={`nt-${incident.id}`} name="resolutionNote" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
        </div>
        <button type="submit" disabled={pending} className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
          Save
        </button>
      </form>
      <Msg res={res} />
    </div>
  );
}

export function PartnerRow({
  partner,
}: {
  partner: { id: string; name: string; servicesNote: string; areasNote: string; contactNote: string; active: boolean; agreementRef: string | null };
}) {
  const [active, setActive] = useState(partner.active);
  const [res, setRes] = useState<SafetyState>(null);
  const [pending, start] = useTransition();

  return (
    <div className="rounded-2xl border border-black/10 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold">{partner.name}</p>
          <p className="text-xs text-muted">
            {partner.servicesNote} · {partner.areasNote} · {partner.contactNote}
          </p>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${active ? "bg-green-soft text-green" : "bg-black/5 text-muted"}`}>
          {active ? "active" : "inactive"}
        </span>
      </div>
      <form action={(fd) => start(async () => setRes(await adminInsurancePartnerAction(null as never, fd)))} className="mt-2 flex flex-wrap items-end gap-2">
        <input type="hidden" name="id" value={partner.id} />
        <input type="hidden" name="name" value={partner.name} />
        <input type="hidden" name="servicesNote" value={partner.servicesNote} />
        <input type="hidden" name="areasNote" value={partner.areasNote} />
        <input type="hidden" name="contactNote" value={partner.contactNote} />
        <div className="w-56">
          <Label htmlFor={`ag-${partner.id}`}>Agreement ref</Label>
          <Input id={`ag-${partner.id}`} name="agreementRef" defaultValue={partner.agreementRef ?? ""} maxLength={120} placeholder="signed-agreement-2026-…" />
        </div>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" name="active" checked={active} onChange={(e) => setActive(e.target.checked)} />
          Active (only with a signed agreement)
        </label>
        <button type="submit" disabled={pending} className="rounded-xl border border-black/15 px-4 py-2 text-sm font-semibold disabled:opacity-50">
          Save
        </button>
      </form>
      <Msg res={res} />
    </div>
  );
}

export function PartnerForm() {
  const [res, setRes] = useState<SafetyState>(null);
  const [pending, start] = useTransition();
  return (
    <form action={(fd) => start(async () => setRes(await adminInsurancePartnerAction(null as never, fd)))} className="mt-3 grid gap-3 sm:grid-cols-2">
      <div>
        <Label htmlFor="p-name">Name</Label>
        <Input id="p-name" name="name" required maxLength={120} />
      </div>
      <div>
        <Label htmlFor="p-contact">Public contact</Label>
        <Input id="p-contact" name="contactNote" required maxLength={300} />
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="p-services">Services (what this partner offers)</Label>
        <Textarea id="p-services" name="servicesNote" rows={2} required maxLength={600} />
      </div>
      <div>
        <Label htmlFor="p-areas">Service areas</Label>
        <Input id="p-areas" name="areasNote" maxLength={300} />
      </div>
      <div>
        <Label htmlFor="p-ag">Agreement ref</Label>
        <Input id="p-ag" name="agreementRef" maxLength={120} />
      </div>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="active" />
        Active (only with a signed agreement)
      </label>
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black disabled:opacity-50">
          Add partner
        </button>
        <Msg res={res} />
      </div>
    </form>
  );
}

export function CoursePublishRow({ slug, title, published, enrollments }: { slug: string; title: string; published: boolean; enrollments: number }) {
  const [pub, setPub] = useState(published);
  const [res, setRes] = useState<SafetyState>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/5 py-2 last:border-0">
      <p className="text-sm">
        <span className="font-semibold">{title}</span> <span className="text-xs text-muted">· {enrollments} enrollments</span>
      </p>
      <form action={(fd) => start(async () => setRes(await adminToggleCourseAction(null as never, fd)))} className="flex items-center gap-2">
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="published" value={pub ? "true" : "false"} />
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} />
          Published
        </label>
        <button type="submit" disabled={pending} className="rounded-xl border border-black/15 px-3 py-1 text-xs font-semibold disabled:opacity-50">
          Save
        </button>
      </form>
      <Msg res={res} />
    </div>
  );
}
