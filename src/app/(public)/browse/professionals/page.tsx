import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Users } from "lucide-react";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Badge, Button, EmptyState } from "@/components/ui/primitives";
import { FilterBar } from "@/components/site/filter-bar";
import { SampleBadge } from "@/components/site/shared";
import { TatariBadge } from "@/components/site/tatari-badge";
import { FeedRefresh } from "@/components/site/refresh";
import { Avatar } from "@/components/ui/primitives";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Browse professionals",
  description: "Discover verified workers by trade, sub-city, verification level and experience.",
  alternates: { canonical: "/browse/professionals" },
};

export const dynamic = "force-dynamic";

const PER_PAGE = 12;

export default async function BrowseProsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const d = getDictionary(await getLocale());
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = sp.q?.trim() ?? "";
  const subCity = sp.subCity ?? "";
  const badgeLevel = Number(sp.badgeLevel) || 0;
  const sort = sp.sort === "exp" ? "exp" : "new";

  const where = {
    user: { isActive: true, ...(badgeLevel ? { verificationLevel: { gte: badgeLevel } } : {}) },
    ...(q ? { OR: [{ headline: { contains: q, mode: "insensitive" as const } }, { bio: { contains: q, mode: "insensitive" as const } }] } : {}),
    ...(subCity ? { subCity } : {}),
  };

  const result = await safeDb(async () => {
    const [total, workers] = await Promise.all([
      prisma.workerProfile.count({ where }),
      prisma.workerProfile.findMany({
        where,
        orderBy: sort === "exp" ? [{ experienceYears: "desc" }] : { updatedAt: "desc" },
        skip: (page - 1) * PER_PAGE,
        take: PER_PAGE,
        include: { user: true },
      }),
    ]);
    return { total, workers };
  });

  const total = result?.total ?? 0;
  const workers = result?.workers ?? [];
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col items-start gap-3">
          <h1 className="font-display text-4xl font-bold">{d.browse.title}</h1>
          <div className="flex flex-wrap gap-2">
            <Link href="/browse/jobs"><Badge tone="muted">{d.browse.tabJobs}</Badge></Link>
            <Badge tone="gold">{d.browse.tabPros}</Badge>
            <FeedRefresh label={d.common.refresh} />
          </div>
        </div>

        <div className="mt-6">
          <FilterBar mode="pros" />
        </div>

        <p className="mt-4 text-sm text-muted">
          {isDbConfigured() ? `${total.toLocaleString()} ${d.browse.results}` : d.common.dbSetup}
        </p>

        <div className="mt-6">
          {!isDbConfigured() || workers.length === 0 ? (
            <EmptyState
              icon={<Users className="size-8" />}
              title={d.stats.launching}
              body={d.browse.emptyPros}
              action={<Link href="/register?role=WORKER"><Button>{d.featured.ctaWorkers}</Button></Link>}
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {workers.map((w) => (
                <li key={w.id} className="lattice-corner flex flex-col gap-3 rounded-2xl border border-line bg-surface/70 p-5 transition-colors hover:border-gold/40">
                  <div className="flex items-center gap-3">
                    <Avatar name={w.user.name} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 truncate font-semibold">
                        {w.user.name} {w.user.isSample && <SampleBadge />}
                      </p>
                      <p className="truncate text-xs text-muted">{w.headline ?? "Skilled worker"}</p>
                    </div>
                  </div>
                  {w.bio && <p className="line-clamp-2 text-sm text-muted">{w.bio}</p>}
                  <div className="flex flex-wrap gap-1.5">
                    <TatariBadge level={w.user.verificationLevel} size={34} withLabel={false} />
                    <Badge tone="muted">{w.experienceYears}+ {d.browse.experienceYears}</Badge>
                    {w.subCity && (
                      <Badge tone="muted">
                        <MapPin className="size-3" aria-hidden="true" /> {w.subCity}
                      </Badge>
                    )}
                    {w.expectedDailyPay && <Badge tone="gold">~{formatMoney(w.expectedDailyPay)}{d.common.perDay}</Badge>}
                  </div>
                  <Link href={`/workers/${encodeURIComponent(w.user.username ?? w.id)}`} className="mt-auto inline-flex items-center gap-2 text-sm font-medium text-gold hover:underline">
                    {d.common.seeProfile} →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {pages > 1 && (
          <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
            {Array.from({ length: Math.min(pages, 7) }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={`/browse/professionals?page=${p}`}
                className={`grid size-10 place-items-center rounded-full border text-sm ${
                  p === page ? "border-gold bg-gold text-[#171105]" : "border-line text-muted hover:border-gold"
                }`}
              >
                {p}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
