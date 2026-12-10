import type { Metadata } from "next";
import { BookOpen, HeartHandshake } from "lucide-react";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { EmptyState, SectionHeading, Badge } from "@/components/ui/primitives";
import { SampleBadge } from "@/components/site/shared";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Stories from the work day",
  description: "Worker stories, hiring guides and safety notes from Tatari — only real, consented stories.",
  alternates: { canonical: "/stories" },
};

export const dynamic = "force-dynamic";

export default async function StoriesPage() {
  const d = getDictionary(await getLocale());

  const stories =
    (await safeDb(() =>
      prisma.story.findMany({ where: { published: true, consentConfirmed: true }, orderBy: { publishedAt: "desc" } }),
    )) ?? [];

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-4xl text-center">
        <h1 className="font-display text-balance text-4xl font-bold sm:text-6xl">{d.stories.title}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{d.stories.subtitle}</p>
      </section>

      <section className="mx-auto mt-16 max-w-5xl">
        {stories.length === 0 ? (
          <EmptyState
            icon={<HeartHandshake className="size-8" />}
            title={d.stats.launching}
            body={d.stories.empty}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {stories.map((s) => (
              <article key={s.id} className="lattice-corner rounded-2xl border border-line bg-surface/70 p-6">
                <div className="flex items-center gap-2">
                  <Badge tone="gold">
                    <BookOpen className="size-3" aria-hidden="true" /> Story
                  </Badge>
                  {s.isSample && <SampleBadge />}
                  {s.publishedAt && <span className="ms-auto text-xs text-muted">{formatDate(s.publishedAt)}</span>}
                </div>
                <h2 className="mt-3 font-display text-xl font-semibold">{s.titleEn}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.excerptEn}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
