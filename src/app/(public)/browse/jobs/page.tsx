import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Briefcase, MapPin, Users } from "lucide-react";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Badge, Button, EmptyState } from "@/components/ui/primitives";
import { FilterBar } from "@/components/site/filter-bar";
import { SampleBadge, MatchDisclaimer } from "@/components/site/shared";
import { ShareButton } from "@/components/phone/share-button";
import { FeedRefresh } from "@/components/site/refresh";
import { formatMoney } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

export const metadata: Metadata = {
  title: "Browse jobs",
  description: "Search real opportunities across Addis Ababa — filter by trade, sub-city, employment type and pay.",
  alternates: { canonical: "/browse/jobs" },
};

export const dynamic = "force-dynamic";

const PER_PAGE = 9;

export default async function BrowseJobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const d = getDictionary(await getLocale());
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const q = sp.q?.trim() ?? "";
  const category = sp.category ?? "";
  const subCity = sp.subCity ?? "";
  const jobType = sp.jobType ?? "";
  const payMin = Number(sp.payMin) || 0;
  const sort = sp.sort === "pay" ? "pay" : "new";

  const where: Prisma.JobWhereInput = { status: "PUBLISHED" };
  if (q) where.OR = [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }];
  if (category) where.category = { slug: category };
  if (subCity) where.subCity = subCity;
  if (jobType) where.jobType = jobType as Prisma.EnumJobTypeFilter["equals"];
  if (payMin > 0) where.payMax = { gte: payMin };

  const result = await safeDb(async () => {
    const [total, jobs] = await Promise.all([
      prisma.job.count({ where }),
      prisma.job.findMany({
        where,
        orderBy: sort === "pay" ? [{ payMax: "desc" }, { createdAt: "desc" }] : { createdAt: "desc" },
        skip: (page - 1) * PER_PAGE,
        take: PER_PAGE,
        include: { org: true, category: true, postedBy: true },
      }),
    ]);
    return { total, jobs };
  });

  const total = result?.total ?? 0;
  const jobs = result?.jobs ?? [];
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  const qs = (p: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (v && k !== "page") params.set(k, v);
    params.set("page", String(p));
    return `/browse/jobs?${params.toString()}`;
  };

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col items-start gap-3">
          <h1 className="font-display text-4xl font-bold">{d.browse.title}</h1>
          <div className="flex flex-wrap gap-2">
            <Badge tone="gold"><Briefcase className="size-3" aria-hidden="true" /> {d.browse.tabJobs}</Badge>
            <Link href="/browse/professionals"><Badge tone="muted"><Users className="size-3" aria-hidden="true" /> {d.browse.tabPros}</Badge></Link>
            <FeedRefresh label={d.common.refresh} />
          </div>
        </div>

        <div className="mt-6">
          <FilterBar mode="jobs" />
        </div>

        <p className="mt-4 text-sm text-muted">
          {isDbConfigured()
            ? `${total.toLocaleString()} ${d.browse.results}`
            : d.common.dbSetup}
        </p>

        <div className="mt-6">
          {!isDbConfigured() || jobs.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="size-8" />}
              title={d.stats.launching}
              body={d.browse.emptyJobs}
              action={<Link href="/register?role=EMPLOYER_OWNER"><Button>{d.featured.ctaJobs}</Button></Link>}
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {jobs.map((j) => (
                <li key={j.id} className="lattice-corner flex flex-col rounded-2xl border border-line bg-surface/70 p-5 transition-colors hover:border-gold/40">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold leading-snug">{j.title}</h2>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {j.isSample && <SampleBadge />}
                      <ShareButton title={`${j.title} — Tatari ታታሪ`} text={j.description.slice(0, 80)} />
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {j.org?.name ?? j.postedBy.name} • {j.category.nameEn}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm text-muted">{j.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Badge tone="gold">
                      {formatMoney(j.payMin)}{j.payMax && j.payMax !== j.payMin ? `–${formatMoney(j.payMax)}` : ""}
                      {j.payPeriod ? ` / ${j.payPeriod.toLowerCase()}` : ""}
                    </Badge>
                    <Badge tone="muted">{j.jobType.replace("_", " ").toLowerCase()}</Badge>
                    {j.isDailyBoard && <Badge tone="green">Daily board</Badge>}
                    {j.subCity && (
                      <Badge tone="muted">
                        <MapPin className="size-3" aria-hidden="true" /> {j.subCity}
                      </Badge>
                    )}
                    <Badge tone="muted">
                      {j.workersNeeded} {d.browse.workersNeeded}
                    </Badge>
                  </div>
                  <div className="mt-auto pt-4">
                    <Link href="/register?role=WORKER" className="inline-flex items-center gap-2 text-sm font-medium text-gold hover:underline">
                      {d.common.apply} <ArrowRight className="size-4" />
                    </Link>
                  </div>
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
                href={qs(p)}
                className={`grid size-10 place-items-center rounded-full border text-sm ${
                  p === page ? "border-gold bg-gold text-[#171105]" : "border-line text-muted hover:border-gold"
                }`}
              >
                {p}
              </Link>
            ))}
          </nav>
        )}

        <MatchDisclaimer className="mt-10" />
      </div>
    </div>
  );
}
