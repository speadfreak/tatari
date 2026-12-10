"use client";

import * as React from "react";
import { Search, FileText } from "lucide-react";
import { useT } from "@/lib/i18n";
import { Input, EmptyState } from "@/components/ui/primitives";

export type HelpItem = { slug: string; title: string; body: string; category: string };

export function HelpSearch({ items }: { items: HelpItem[] }) {
  const t = useT();
  const [q, setQ] = React.useState("");

  const filtered = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter(
      (i) => i.title.toLowerCase().includes(needle) || i.body.toLowerCase().includes(needle) || i.category.toLowerCase().includes(needle),
    );
  }, [q, items]);

  return (
    <div>
      <div className="relative mx-auto max-w-xl">
        <Search className="absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("contact.searchHelp")}
          className="ps-11"
          aria-label={t("contact.searchHelp")}
        />
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {filtered.map((item) => (
          <article key={item.slug} className="lattice-corner rounded-2xl border border-line bg-surface/70 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-gold">
              <FileText className="size-3.5" aria-hidden="true" /> {item.category}
            </div>
            <h2 className="mt-2 font-display text-lg font-semibold">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{item.body}</p>
          </article>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="mt-8">
          <EmptyState
            icon={<Search className="size-8" />}
            title={t("common.none")}
            body={t("contact.searchHelp")}
            action={
              <button onClick={() => setQ("")} className="rounded-full border border-line px-5 py-2 text-sm text-ink hover:border-gold">
                {t("browse.clearFilters")}
              </button>
            }
          />
        </div>
      )}
    </div>
  );
}
