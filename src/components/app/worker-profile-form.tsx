"use client";

import * as React from "react";
import { useActionState } from "react";
import { Loader2, Save } from "lucide-react";
import { useT } from "@/lib/i18n";
import { updateWorkerProfileAction, type ProfileState } from "@/actions/profile";
import { Button, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { ADDIS_SUB_CITIES } from "@/lib/taxonomy";

export function WorkerProfileForm({
  profile,
}: {
  profile: {
    headline: string | null;
    bio: string | null;
    subCity: string | null;
    radiusKm: number;
    experienceYears: number;
    expectedDailyPay: number | null;
    availability: string | null;
    workPassportPublic: boolean;
  } | null;
}) {
  const t = useT();
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateWorkerProfileAction, null);

  return (
    <form action={action} className="space-y-5">
      <div>
        <Label htmlFor="headline">{t("workerApp.headline")}</Label>
        <Input id="headline" name="headline" defaultValue={profile?.headline ?? ""} placeholder="Mason — 8 years on residential sites" />
      </div>
      <div>
        <Label htmlFor="bio">{t("workerApp.bio")}</Label>
        <Textarea id="bio" name="bio" defaultValue={profile?.bio ?? ""} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="subCity">{t("workerApp.subCity")}</Label>
          <Select id="subCity" name="subCity" defaultValue={profile?.subCity ?? ""}>
            <option value="">—</option>
            {ADDIS_SUB_CITIES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="availability">{t("workerApp.availability")}</Label>
          <Select id="availability" name="availability" defaultValue={profile?.availability ?? "FULL_TIME"}>
            <option value="FULL_TIME">Full time</option>
            <option value="WEEKDAYS">Weekdays</option>
            <option value="WEEKENDS">Weekends</option>
            <option value="DAILY">Daily board</option>
          </Select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label htmlFor="experienceYears">{t("workerApp.experience")}</Label>
          <Input id="experienceYears" name="experienceYears" type="number" min={0} max={60} defaultValue={profile?.experienceYears ?? 0} />
        </div>
        <div>
          <Label htmlFor="expectedDailyPay">{t("workerApp.expectedPay")}</Label>
          <Input id="expectedDailyPay" name="expectedDailyPay" type="number" min={0} defaultValue={profile?.expectedDailyPay ?? ""} />
        </div>
        <div>
          <Label htmlFor="radiusKm">{t("workerApp.radius")}</Label>
          <Input id="radiusKm" name="radiusKm" type="number" min={1} max={120} defaultValue={profile?.radiusKm ?? 10} />
        </div>
      </div>
      <label className="flex items-center gap-3 rounded-xl border border-line bg-surface/70 p-4">
        <input type="checkbox" name="workPassportPublic" defaultChecked={profile?.workPassportPublic ?? false} className="size-4 accent-[var(--gold)]" />
        <span>
          <span className="text-sm font-medium">{t("workerApp.passport")}</span>
          <span className="block text-xs text-muted">{profile?.workPassportPublic ? t("workerApp.passportOn") : t("workerApp.passportOff")}</span>
        </span>
      </label>
      {state?.ok && <p className="rounded-xl border border-green/40 bg-green-soft p-3 text-sm text-green">Saved — profile updated.</p>}
      {state?.error === "DB_UNCONFIGURED" && <p className="rounded-xl border border-gold/30 bg-gold-soft p-3 text-xs">{t("common.dbSetup")}</p>}
      {state?.error && state.error !== "DB_UNCONFIGURED" && <p className="rounded-xl border border-red/40 bg-red-soft p-3 text-xs text-red">{t("common.error")}</p>}
      <Button type="submit" disabled={pending} size="lg">
        {pending ? <Loader2 className="animate-spin" /> : <Save />}
        {pending ? t("common.saving") : t("common.save")}
      </Button>
    </form>
  );
}
