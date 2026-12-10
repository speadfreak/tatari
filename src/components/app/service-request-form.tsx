"use client";

import * as React from "react";
import { useActionState } from "react";
import { Loader2, Send } from "lucide-react";
import { useT } from "@/lib/i18n";
import { createServiceRequestAction, type ServiceState } from "@/actions/services";
import { Button, Input, Label, Select, Textarea } from "@/components/ui/form-bits";
import { ADDIS_SUB_CITIES } from "@/lib/taxonomy";

export function ServiceRequestForm({ categories }: { categories: { id: string; name: string }[] }) {
  const t = useT();
  const [state, action, pending] = useActionState<ServiceState, FormData>(createServiceRequestAction, null);
  const err = state?.error
    ? state.error === "DB_UNCONFIGURED"
      ? t("common.dbSetup")
      : state.error === "INVALID"
        ? "Please describe the job (min 20 chars) and choose a category."
        : t("common.error")
    : null;

  return (
    <form action={action} className="space-y-4">
      <div>
        <Label htmlFor="reqTitle">{t("customerApp.whatNeed")}</Label>
        <Input id="reqTitle" name="title" required minLength={6} maxLength={120} placeholder="Living room painting, 2 rooms…" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="reqCat">Category</Label>
          <Select id="reqCat" name="categoryId" required>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="reqCity">{t("workerApp.subCity")}</Label>
          <Select id="reqCity" name="subCity">
            <option value="">—</option>
            {ADDIS_SUB_CITIES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="reqDesc">{t("customerApp.describe")}</Label>
        <Textarea id="reqDesc" name="description" required minLength={20} maxLength={4000} />
      </div>
      <div>
        <Label htmlFor="reqDate">{t("customerApp.schedule")}</Label>
        <Input id="reqDate" name="scheduledFor" type="date" />
      </div>
      {state?.ok && <p className="rounded-xl border border-green/40 bg-green-soft p-3 text-sm text-green">{t("customerApp.requestSent")}</p>}
      {err && <p className="rounded-xl border border-red/40 bg-red-soft p-3 text-xs text-red">{err}</p>}
      <Button type="submit" disabled={pending} size="lg">
        {pending ? <Loader2 className="animate-spin" /> : <Send />}
        {pending ? t("common.sending") : t("customerApp.sendRequest")}
      </Button>
    </form>
  );
}
