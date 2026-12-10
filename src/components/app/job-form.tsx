"use client";

import * as React from "react";
import { useActionState } from "react";
import { Loader2, Send } from "lucide-react";
import { useT } from "@/lib/i18n";
import { createJobAction, type JobState } from "@/actions/jobs";
import { Button, Input, Label, Select, Textarea, Checkbox } from "@/components/ui/form-bits";
import { ADDIS_SUB_CITIES } from "@/lib/taxonomy";

const JOB_TYPES = ["DAILY", "TEMPORARY", "PERMANENT", "CONTRACT", "SEASONAL", "PART_TIME", "PROJECT"] as const;

export function JobForm({ categories }: { categories: { id: string; name: string }[] }) {
  const t = useT();
  const [state, action, pending] = useActionState<JobState, FormData>(createJobAction, null);
  const errorText: Record<string, string> = {
    INVALID: "Please check the form — title (min 6 chars), description (min 30 chars) and category are required.",
    FORBIDDEN: "Only employer accounts can post jobs.",
    RATE_LIMITED: "Too many posts this hour. Please wait a bit.",
    DB_UNCONFIGURED: t("common.dbSetup"),
  };
  const err = state?.error ? errorText[state.error] ?? t("common.error") : null;

  return (
    <form action={action} className="space-y-5">
      <div>
        <Label htmlFor="title">{t("employerApp.jobTitle")}</Label>
        <Input id="title" name="title" required minLength={6} maxLength={120} placeholder="Masons needed — 3-week apartment finishing" />
      </div>
      <div>
        <Label htmlFor="description">{t("employerApp.description")}</Label>
        <Textarea id="description" name="description" required minLength={30} maxLength={5000} placeholder="Describe the work, site conditions, working hours, materials…" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="categoryId">{t("employerApp.category")}</Label>
          <Select id="categoryId" name="categoryId" required>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="jobType">{t("employerApp.jobType")}</Label>
          <Select id="jobType" name="jobType" defaultValue="DAILY">
            {JOB_TYPES.map((jt) => (
              <option key={jt} value={jt}>{jt.replace("_", " ").toLowerCase()}</option>
            ))}
          </Select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <div>
          <Label htmlFor="payMin">{t("employerApp.payRange")}</Label>
          <Input id="payMin" name="payMin" type="number" min={0} placeholder="min" inputMode="numeric" />
        </div>
        <div className="sm:pt-7">
          <Input id="payMax" name="payMax" type="number" min={0} placeholder="max" inputMode="numeric" />
        </div>
        <div>
          <Label htmlFor="payPeriod">{t("employerApp.payPeriod")}</Label>
          <Select id="payPeriod" name="payPeriod" defaultValue="DAY">
            {["HOUR", "DAY", "WEEK", "MONTH", "CONTRACT"].map((p) => (
              <option key={p} value={p}>{p.toLowerCase()}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="workersNeeded">{t("employerApp.workersNeeded")}</Label>
          <Input id="workersNeeded" name="workersNeeded" type="number" min={1} max={500} defaultValue={1} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="subCity">{t("employerApp.subCity")}</Label>
          <Select id="subCity" name="subCity">
            <option value="">—</option>
            {ADDIS_SUB_CITIES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="durationDays">{t("employerApp.duration")}</Label>
          <Input id="durationDays" name="durationDays" type="number" min={1} max={3650} />
        </div>
        <div>
          <Label htmlFor="startDate">{t("employerApp.startDate")}</Label>
          <Input id="startDate" name="startDate" type="date" />
        </div>
      </div>
      <div>
        <Label htmlFor="requirements">{t("employerApp.requirements")}</Label>
        <Textarea id="requirements" name="requirements" className="min-h-[80px]" placeholder="Experience, tools, certifications…" />
      </div>
      <div>
        <Label htmlFor="safetyNotes">{t("employerApp.safetyNotes")}</Label>
        <Textarea id="safetyNotes" name="safetyNotes" className="min-h-[80px]" placeholder="Safety boots and helmet required; site induction on day one…" />
      </div>
      <Checkbox id="isDailyBoard" name="isDailyBoard" label="Show on the Daily Work Board (Today in my area)" />
      {err && <p className="rounded-xl border border-red/40 bg-red-soft p-3 text-xs text-red">{err}</p>}
      {state?.ok && <p className="rounded-xl border border-green/40 bg-green-soft p-3 text-sm text-green">{t("employerApp.posted")}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" name="intent" value="publish" disabled={pending} size="lg">
          {pending ? <Loader2 className="animate-spin" /> : <Send />}
          {t("employerApp.postCta")}
        </Button>
        <Button type="submit" name="intent" value="draft" variant="outline" disabled={pending}>
          {t("employerApp.draftCta")}
        </Button>
      </div>
    </form>
  );
}
