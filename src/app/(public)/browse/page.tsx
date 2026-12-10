import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, MapPin, Users } from "lucide-react";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { SampleBadge } from "@/components/site/shared";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Browse the marketplace",
  description: "Search verified workers and real opportunities across Addis Ababa's sub-cities.",
  alternates: { canonical: "/browse" },
};

export const dynamic = "force-dynamic";

export default async function BrowseHub() {
  const d = getDictionary(await getLocale());
  const [jobs, pros] = await Promise.all([
    isDbConfigured()
      ? safeDb(() => prisma.job.count({ where: { status: "PUBLISHED" } }))
      : Promise.resolve(0),
    isDbConfigured()
      ? safeDb(() => prisma.workerProfile.count())
      : Promise.resolve(0),
  ]);

  const tiles = [
    { href: "/browse/jobs", icon: Briefcase, title: d.browse.tabJobs, sub: d.browse.dailyBoardNote, count: jobs ?? 0 },
    { href: "/browse/professionals", icon: Users, title: d.browse.tabPros, sub: d.browse.subtitle, count: pros ?? 0 },
  ];

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="font-display text-balance text-4xl font-bold sm:text-6xl">{d.browse.title}</h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{d.browse.subtitle}</p>
      </div>
      <div className="mx-auto mt-12 grid max-w-3xl gap-4 sm:grid-cols-2">
        {tiles.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className="lattice-corner group rounded-3xl border border-line bg-surface/70 p-8 text-center transition-colors hover:border-gold/50"
          >
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-gold-soft text-gold">
              <t.icon className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-xl font-bold">{t.title}</h2>
            <p className="mt-1 text-xs text-muted">{t.sub}</p>
            <p className="mt-3 font-display text-3xl font-bold text-gold">{(t.count ?? 0).toLocaleString()}</p>
            <p className="text-xs text-muted">{d.browse.results}</p>
          </Link>
        ))}
      </div>
      <div className="mx-auto mt-10 max-w-3xl">
        <Card className="flex items-center gap-4">
          <MapPin className="size-6 shrink-0 text-gold" aria-hidden="true" />
          <div>
            <p className="font-semibold">{d.browse.dailyBoard}</p>
            <p className="text-sm text-muted">{d.browse.dailyBoardNote}</p>
          </div>
          <Link href="/browse/jobs?jobType=DAILY" className="ms-auto">
            <Badge tone="gold">{d.common.viewAll} →</Badge>
          </Link>
        </Card>
      </div>
    </div>
  );
}
