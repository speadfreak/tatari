import type { Metadata } from "next";
import Link from "next/link";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Card, EmptyState } from "@/components/ui/primitives";
import { priceDisplay } from "@/lib/tools-hub/pricing";
import { RentalRequestForm } from "@/components/app/tools-hub";

export const metadata: Metadata = {
  title: "Tools & Materials Hub",
  description:
    "Find verified suppliers for tools and construction materials. Request, compare quotes side by side, order as a record — Tatari is not a checkout and never invents prices.",
  alternates: { canonical: "/tools" },
};

export const dynamic = "force-dynamic";

export default async function ToolsPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const lang = locale === "am" ? "am" : "en";
  const user = await getSessionUser();

  const [activeSuppliers, promoted, items] = await Promise.all([
    safeDb(() =>
      prisma.supplier.findMany({
        where: { status: "ACTIVE" },
        select: { id: true, name: true, kind: true, city: true, subCities: true, verifiedBadge: true, aboutNote: true },
        take: 50,
        orderBy: { name: "asc" },
      }),
    ),
    safeDb(() =>
      prisma.promotionSlot.findMany({
        where: { status: "ACTIVE", endsAt: { gte: new Date() } },
        select: { supplierId: true },
      }),
    ),
    safeDb(() =>
      prisma.catalogItem.findMany({
        where: { available: true, supplier: { status: "ACTIVE" } },
        select: {
          id: true,
          kind: true,
          name: true,
          unit: true,
          priceEtb: true,
          priceUpdatedAt: true,
          qtyAvailable: true,
          supplier: { select: { id: true, name: true, verifiedBadge: true } },
        },
        take: 60,
        orderBy: { updatedAt: "desc" },
      }),
    ),
  ]);

  const promotedIds = new Set((promoted ?? []).map((p) => p.supplierId));
  const suppliers = [...(activeSuppliers ?? [])].sort(
    (a, b) => Number(promotedIds.has(b.id)) - Number(promotedIds.has(a.id)),
  );

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-4xl text-center">
        <h1 className="font-display text-balance text-4xl font-bold sm:text-6xl">
          {d.tools.title} <span className="text-gold">· መሣሪያና ቁሳቁስ</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{d.tools.subtitle}</p>
        <div className="mx-auto mt-4 max-w-xl rounded-2xl border border-gold/30 bg-gold-soft px-4 py-3 text-sm">
          {d.tools.quoteModelNote}
        </div>
      </section>

      <section className="mx-auto mt-14 max-w-6xl">
        <h2 className="font-display text-2xl font-bold">{d.tools.suppliersTitle}</h2>
        {(suppliers ?? []).length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title={d.tools.noSuppliersTitle}
              body={d.tools.noSuppliersBody}
              action={
                <Link href="/app/supplier" className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black">
                  {d.tools.becomeSupplier}
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(suppliers ?? []).map((s) => (
              <Card key={s.id} className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-semibold">{s.name}</h3>
                  {s.verifiedBadge !== "NONE" ? (
                    <span className="rounded-full bg-green-soft px-2 py-0.5 text-[11px] font-bold uppercase text-green">
                      {s.verifiedBadge === "VERIFIED" ? d.tools.verifiedSupplier : d.tools.basicSupplier}
                    </span>
                  ) : null}
                </div>
                {promotedIds.has(s.id) ? (
                  <p className="mt-1 text-[11px] font-bold uppercase tracking-wide text-gold">{d.tools.promotedLabel}</p>
                ) : null}
                <p className="mt-2 text-sm text-muted">{s.aboutNote ?? d.tools.noDescription}</p>
                <p className="mt-2 text-xs text-muted/80">
                  {s.city} · {(() => {
                    try {
                      return (JSON.parse(s.subCities) as string[]).join(", ") || "—";
                    } catch {
                      return "—";
                    }
                  })()}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto mt-14 max-w-6xl">
        <h2 className="font-display text-2xl font-bold">{d.tools.catalogTitle}</h2>
        <p className="mt-1 text-sm text-muted">{d.tools.catalogNote}</p>
        {(items ?? []).length === 0 ? (
          <div className="mt-4">
            <EmptyState title={d.tools.noItemsTitle} body={d.tools.noItemsBody} />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(items ?? []).map((it) => (
              <Card key={it.id} className="p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-semibold">{it.name}</h3>
                  <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-bold uppercase text-muted">
                    {it.kind === "TOOL_RENTAL" ? d.tools.rental : d.tools.material}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">{it.supplier.name} · per {it.unit}</p>
                <p className="mt-2 text-sm font-semibold">{priceDisplay(it.priceEtb, it.priceUpdatedAt, lang)}</p>
                {it.kind === "TOOL_RENTAL" && user ? <RentalRequestForm itemId={it.id} /> : null}
                {it.kind === "TOOL_RENTAL" && !user ? (
                  <p className="mt-2 text-xs text-muted">
                    <Link href="/login" className="font-semibold text-gold underline">{d.common.login}</Link> — {d.tools.loginToRent}
                  </p>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto mt-14 max-w-3xl">
        <Card className="p-5">
          <h2 className="font-display text-lg font-bold">{d.tools.howItWorksTitle}</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
            <li>{d.tools.step1}</li>
            <li>{d.tools.step2}</li>
            <li>{d.tools.step3}</li>
            <li>{d.tools.step4}</li>
          </ol>
          <p className="mt-4 rounded-xl bg-gold-soft px-3 py-2 text-xs">{d.tools.workersFreeNote}</p>
        </Card>
      </section>
    </div>
  );
}
