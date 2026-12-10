import type { Metadata } from "next";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { SectionHeading } from "@/components/ui/primitives";
import { HelpSearch, type HelpItem } from "@/components/site/help-search";
import { FAQSection } from "@/components/site/faq-section";

export const metadata: Metadata = {
  title: "Help Center",
  description: "Searchable help articles for workers, employers and customers on Tatari.",
  alternates: { canonical: "/help" },
};

export const dynamic = "force-dynamic";

export default async function HelpPage() {
  const d = getDictionary(await getLocale());

  const rows = await safeDb(() =>
    prisma.helpArticle.findMany({ where: { published: true }, orderBy: { order: "asc" } }),
  );
  const items: HelpItem[] =
    rows?.map((r) => ({ slug: r.slug, title: r.titleEn, body: r.bodyEn, category: r.category })) ?? [];

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-4xl text-center">
        <h1 className="font-display text-balance text-4xl font-bold sm:text-6xl">{d.contact.helpTitle}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{d.contact.helpSubtitle}</p>
      </section>

      <section className="mx-auto mt-12 max-w-5xl">
        {!isDbConfigured() && (
          <p className="mx-auto mb-8 max-w-xl rounded-xl border border-gold/30 bg-gold-soft p-3 text-center text-xs text-ink/80">
            {d.common.dbSetup}
          </p>
        )}
        <HelpSearch items={items} />
      </section>

      <section className="mx-auto mt-20 max-w-3xl">
        <SectionHeading title={d.faqHome.title} />
        <FAQSection />
      </section>
    </div>
  );
}
