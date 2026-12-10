"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, RotateCcw, Search } from "lucide-react";
import { useT } from "@/lib/i18n";
import { CATEGORIES, ADDIS_SUB_CITIES } from "@/lib/taxonomy";
import { Button, Input, Label, Select } from "@/components/ui/primitives";

export type FilterField =
  | "q"
  | "category"
  | "subCity"
  | "jobType"
  | "payMin"
  | "badgeLevel"
  | "sort";

/** URL-synced filter bar — shareable, no state loss, mobile-first layout. */
export function FilterBar({
  mode,
}: {
  mode: "jobs" | "pros";
}) {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = React.useTransition();

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    startTransition(() => router.replace(`${mode === "jobs" ? "/browse/jobs" : "/browse/professionals"}?${next.toString()}`, { scroll: false }));
  };

  const val = (k: string) => params.get(k) ?? "";

  return (
    <div className="lattice-corner rounded-2xl border border-line bg-surface/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-end gap-3">
        <div className="relative min-w-[200px] flex-1">
          <Label htmlFor="f-q">{t("browse.keyword")}</Label>
          <Search className="absolute bottom-3 start-3.5 size-4 text-muted" aria-hidden="true" />
          <Input
            id="f-q"
            defaultValue={val("q")}
            onKeyDown={(e) => e.key === "Enter" && set("q", (e.target as HTMLInputElement).value)}
            onBlur={(e) => val("q") !== e.target.value && set("q", e.target.value)}
            placeholder={t("common.search") + "…"}
            className="ps-10"
          />
        </div>
        <div className="w-full sm:w-52">
          <Label htmlFor="f-cat">{t("browse.category")}</Label>
          <Select id="f-cat" value={val("category")} onChange={(e) => set("category", e.target.value)}>
            <option value="">{t("browse.any")}</option>
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>{c.en}</option>
            ))}
          </Select>
        </div>
        <div className="w-full sm:w-44">
          <Label htmlFor="f-city">{t("browse.subCity")}</Label>
          <Select id="f-city" value={val("subCity")} onChange={(e) => set("subCity", e.target.value)}>
            <option value="">{t("browse.any")}</option>
            {ADDIS_SUB_CITIES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
        </div>
        {mode === "jobs" ? (
          <>
            <div className="w-full sm:w-40">
              <Label htmlFor="f-type">{t("browse.jobType")}</Label>
              <Select id="f-type" value={val("jobType")} onChange={(e) => set("jobType", e.target.value)}>
                <option value="">{t("browse.any")}</option>
                {["DAILY", "TEMPORARY", "PERMANENT", "CONTRACT", "SEASONAL", "PART_TIME", "PROJECT"].map((jt) => (
                  <option key={jt} value={jt}>{jt.replace("_", " ").toLowerCase()}</option>
                ))}
              </Select>
            </div>
            <div className="w-full sm:w-36">
              <Label htmlFor="f-pay">{t("browse.payMin")}</Label>
              <Input
                id="f-pay"
                type="number"
                min={0}
                defaultValue={val("payMin")}
                onBlur={(e) => set("payMin", e.target.value)}
                inputMode="numeric"
              />
            </div>
            <div className="w-full sm:w-40">
              <Label htmlFor="f-sort">{t("browse.sort")}</Label>
              <Select id="f-sort" value={val("sort")} onChange={(e) => set("sort", e.target.value)}>
                <option value="new">{t("browse.sortNew")}</option>
                <option value="pay">{t("browse.sortPayHigh")}</option>
              </Select>
            </div>
          </>
        ) : (
          <>
            <div className="w-full sm:w-40">
              <Label htmlFor="f-badge">{t("browse.badgeLevel")}</Label>
              <Select id="f-badge" value={val("badgeLevel")} onChange={(e) => set("badgeLevel", e.target.value)}>
                <option value="">{t("browse.any")}</option>
                {[1, 2, 3, 4].map((l) => (
                  <option key={l} value={l}>Level {l}+</option>
                ))}
              </Select>
            </div>
            <div className="w-full sm:w-40">
              <Label htmlFor="f-sort">{t("browse.sort")}</Label>
              <Select id="f-sort" value={val("sort")} onChange={(e) => set("sort", e.target.value)}>
                <option value="new">{t("browse.sortNew")}</option>
                <option value="exp">{t("browse.sortRating")}</option>
              </Select>
            </div>
          </>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => startTransition(() => router.replace(mode === "jobs" ? "/browse/jobs" : "/browse/professionals"))}
          disabled={pending}
        >
          <RotateCcw /> {t("browse.clearFilters")}
        </Button>
        <span className="hidden items-center gap-1.5 text-xs text-muted sm:flex">
          <Filter className="size-3.5" aria-hidden="true" /> URL-synced
        </span>
      </div>
    </div>
  );
}
