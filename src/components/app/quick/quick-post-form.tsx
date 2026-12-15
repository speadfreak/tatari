"use client";

import * as React from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { postQuickJobAction, paySuggestionAction, type QuickJobState } from "@/actions/quick-jobs";
import { Button, Card, Input, Label, Select, Textarea } from "@/components/ui/primitives";
import { useT } from "@/lib/i18n";
import { SUB_CITIES } from "@/lib/quick-jobs/geo";
import { actionErrorT } from "./actions";
import { haptic } from "@/lib/haptics";

type CategoryOption = { id: string; slug: string; nameEn: string; nameAm: string; icon: string };

/**
 * Quick Post — one screen, phone-first, under 60 seconds.
 * Pay suggestion comes from REAL marketplace data (labeled honestly);
 * location uses GPS only with explicit consent, stored approximately.
 */
export function QuickPostForm({ categories, feePreview }: { categories: CategoryOption[]; feePreview: string }) {
  const t = useT();
  const router = useRouter();
  const [state, formAction, pending] = useActionState<QuickJobState, FormData>(postQuickJobAction, null);
  const [catId, setCatId] = React.useState(categories[0]?.id ?? "");
  const [pay, setPay] = React.useState("");
  const [workers, setWorkers] = React.useState(1);
  const [period, setPeriod] = React.useState("HOUR");
  const [hours, setHours] = React.useState(8);
  const [suggest, setSuggest] = React.useState<{ median: number | null; sampleSize: number } | null>(null);
  const [suggesting, setSuggesting] = React.useState(false);
  const [geoState, setGeoState] = React.useState<"idle" | "granted" | "denied" | "unsupported">("idle");

  React.useEffect(() => {
    if (state?.ok && state.id) {
      haptic("success");
      router.push(`/app/business/quick/${state.id}`);
    }
  }, [state, router]);

  const suggestPay = async () => {
    setSuggesting(true);
    try {
      const data = await paySuggestionAction(catId);
      setSuggest(data);
      if (data.median) setPay(String(data.median));
    } finally {
      setSuggesting(false);
    }
  };

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) return setGeoState("unsupported");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        (document.getElementById("qj-lat") as HTMLInputElement).value = String(pos.coords.latitude);
        (document.getElementById("qj-lng") as HTMLInputElement).value = String(pos.coords.longitude);
        setGeoState("granted");
      },
      () => setGeoState("denied"),
      { timeout: 8000, maximumAge: 300000 },
    );
  };

  const payNum = Number(pay) || 0;
  const estValue = period === "HOUR" ? payNum * workers * hours : payNum * workers;

  return (
    <Card className="p-5 sm:p-6">
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="lat" id="qj-lat" />
        <input type="hidden" name="lng" id="qj-lng" />

        <div>
          <Label htmlFor="qj-cat">{t("quickJobs.form.trade")}</Label>
          <Select id="qj-cat" name="categoryId" value={catId} onChange={(e) => setCatId(e.target.value)} className="mt-1.5 w-full">
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.nameEn} · {c.nameAm}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="qj-workers">{t("quickJobs.form.workers")}</Label>
            <Input id="qj-workers" name="workersNeeded" type="number" min={1} max={20} value={workers} onChange={(e) => setWorkers(Number(e.target.value) || 1)} className="mt-1.5 w-full" inputMode="numeric" />
          </div>
          <div>
            <Label htmlFor="qj-period">{t("quickJobs.form.payPeriod")}</Label>
            <Select id="qj-period" name="payPeriod" value={period} onChange={(e) => setPeriod(e.target.value)} className="mt-1.5 w-full">
              <option value="HOUR">{t("quickJobs.pay.hour")}</option>
              <option value="DAY">{t("quickJobs.pay.day")}</option>
              <option value="FIXED">{t("quickJobs.pay.fixed")}</option>
            </Select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="qj-pay">{t("quickJobs.form.pay")} (ETB)</Label>
            <button type="button" onClick={suggestPay} disabled={suggesting || !catId} className="text-xs font-medium text-gold hover:underline">
              {suggesting ? t("common.loading") : t("quickJobs.form.suggestPay")}
            </button>
          </div>
          <Input id="qj-pay" name="payAmount" type="number" min={1} step="0.5" required value={pay} onChange={(e) => setPay(e.target.value)} className="mt-1.5 w-full" inputMode="decimal" placeholder="450" />
          {suggest && (
            <p className="mt-1.5 text-xs text-muted">
              {suggest.median
                ? `${t("quickJobs.form.suggestion")}: ${suggest.median} ETB · ${t("quickJobs.form.sampleSize").replace("{n}", String(suggest.sampleSize))}`
                : t("quickJobs.form.noData")}
            </p>
          )}
          {suggest?.median && payNum && payNum < suggest.median * 0.6 && (
            <p className="mt-1 text-xs font-medium text-red">{t("quickJobs.form.lowPayWarning")}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="qj-start">{t("quickJobs.form.start")}</Label>
            <Select id="qj-start" name="startOption" className="mt-1.5 w-full">
              <option value="NOW">{t("quickJobs.start.now")}</option>
              <option value="IN_1H">{t("quickJobs.start.in1h")}</option>
              <option value="TODAY">{t("quickJobs.start.today")}</option>
              <option value="TOMORROW">{t("quickJobs.start.tomorrow")}</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="qj-hours">{t("quickJobs.form.duration")}</Label>
            <Input id="qj-hours" name="durationHours" type="number" min={1} max={24} value={hours} onChange={(e) => setHours(Number(e.target.value) || 8)} className="mt-1.5 w-full" inputMode="numeric" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="qj-subcity">{t("quickJobs.form.subCity")}</Label>
            <Select id="qj-subcity" name="subCity" className="mt-1.5 w-full">
              <option value="">—</option>
              {SUB_CITIES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="qj-woreda">{t("quickJobs.form.woreda")}</Label>
            <Input id="qj-woreda" name="woreda" className="mt-1.5 w-full" placeholder="W3" />
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface-2/60 p-3">
          <p className="text-xs font-semibold">{t("quickJobs.form.locationTitle")}</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">{t("quickJobs.form.locationPrivacy")}</p>
          <div className="mt-2 flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" name="locationConsent" value="on" className="accent-[#E8A317]" />
              {t("quickJobs.form.useGps")}
            </label>
            <button type="button" onClick={useMyLocation} className="text-xs font-medium text-gold hover:underline">
              {t("quickJobs.form.pinLocation")}
            </button>
            {geoState === "granted" && <span className="text-xs text-green">✓ {t("quickJobs.form.gpsOk")}</span>}
            {geoState === "denied" && <span className="text-xs text-muted">{t("quickJobs.form.gpsDenied")}</span>}
          </div>
        </div>

        <div>
          <Label htmlFor="qj-note">{t("quickJobs.form.note")}</Label>
          <Textarea id="qj-note" name="note" rows={3} maxLength={500} className="mt-1.5 w-full" placeholder={t("quickJobs.form.notePlaceholder")} />
        </div>

        <div>
          <Label htmlFor="qj-safety">{t("quickJobs.form.safety")}</Label>
          <Input id="qj-safety" name="safetyNotes" className="mt-1.5 w-full" placeholder={t("quickJobs.form.safetyPlaceholder")} />
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="toolsProvided" className="accent-[#E8A317]" />
            {t("quickJobs.form.toolsProvided")}
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="autoConfirm" className="accent-[#E8A317]" />
            {t("quickJobs.form.autoConfirm")}
          </label>
        </div>

        {/* Fee transparency — shown BEFORE submit, always honest */}
        <p className="rounded-lg border border-line bg-surface-2/60 px-3 py-2 text-[11px] text-muted">{feePreview}</p>

        {state?.error && <p className="rounded-lg bg-red-soft px-3 py-2 text-sm text-red">{actionErrorT(state.error, t) ?? state.error}</p>}

        <Button type="submit" disabled={pending} className="w-full" size="lg">
          {pending ? t("common.saving") : t("quickJobs.form.submit")}
        </Button>
        <p className="text-center text-[11px] text-muted">{t("quickJobs.disclaimer")}</p>
      </form>
    </Card>
  );
}
