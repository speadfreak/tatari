"use client";

import { useState, useTransition } from "react";
import { agentRegisterLineWorkerAction, type LineState } from "@/actions/line";
import { Input, Label, Select } from "@/components/ui/primitives";
import { useT } from "@/lib/i18n";

const TRADES = [
  { slug: "masonry", label: "Masonry · ጠረጴርነት" },
  { slug: "concrete", label: "Concrete · ኮንክሪት ሥራ" },
  { slug: "scaffolding", label: "Scaffolding · ሰላላ" },
  { slug: "helpers", label: "Helper · የግንባታ ረዳት" },
  { slug: "residential-wiring", label: "Wiring · ገመድ ሥራ" },
  { slug: "plumbing-general", label: "Plumbing · ቱቦላይንግ" },
  { slug: "painting", label: "Painting · ሳህን ቅብ" },
  { slug: "welding", label: "Welding · ጥፍጥፍ" },
];

const SUB_CITIES = [
  "Addis Ketema", "Akaky Kaliti", "Arada", "Bole", "Gullele", "Kirkos",
  "Kolfe Keranio", "Lideta", "Nifas Silk-Lafto", "Yeka", "Lemi Kura",
];

export function AgentLineRegisterForm() {
  const t = useT();
  const [res, setRes] = useState<LineState>(null);
  const [pending, start] = useTransition();
  const [consent, setConsent] = useState(false);

  return (
    <form
      className="mt-4 grid gap-3 sm:grid-cols-2"
      action={(fd) => {
        fd.set("consent", consent ? "yes" : "no");
        start(async () => setRes(await agentRegisterLineWorkerAction(null as never, fd)));
      }}
    >
      <div>
        <Label htmlFor="ag-name">{t("line.agentWorkerName")}</Label>
        <Input id="ag-name" name="name" required maxLength={80} />
      </div>
      <div>
        <Label htmlFor="ag-phone">{t("line.agentWorkerPhone")}</Label>
        <Input id="ag-phone" name="phone" required placeholder="+2519…" pattern="^\+?[0-9]{9,15}$" />
      </div>
      <div>
        <Label htmlFor="ag-trade">{t("line.agentWorkerTrade")}</Label>
        <Select id="ag-trade" name="tradeSlug" defaultValue="helpers">
          {TRADES.map((tr) => (
            <option key={tr.slug} value={tr.slug}>{tr.label}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="ag-sub">{t("line.agentWorkerSubCity")}</Label>
        <Select id="ag-sub" name="subCity" defaultValue="Bole">
          {SUB_CITIES.map((sc) => (
            <option key={sc} value={sc}>{sc}</option>
          ))}
        </Select>
      </div>
      <label className="flex items-start gap-2 text-xs leading-relaxed text-muted sm:col-span-2">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
        {t("line.agentConsent")}
      </label>
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending || !consent} className="rounded-xl bg-gold px-5 py-2 text-sm font-semibold text-black disabled:opacity-50">
          {pending ? t("common.sending") : t("line.agentRegisterCta")}
        </button>
        {res?.error ? <p className="mt-2 text-sm text-red">{res.error.replaceAll("_", " ").toLowerCase()}</p> : null}
        {res?.message ? <p className="mt-2 text-sm text-green">{res.message}</p> : null}
      </div>
    </form>
  );
}
