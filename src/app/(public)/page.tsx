import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { flags } from "@/lib/flags";
import { getExperienceConfig, getHeroSlogans } from "@/lib/experience";
import { HomeClient, type FeaturedJob, type FeaturedWorker } from "@/components/site/home-client";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tatari (ታታሪ) — Your skill is your strength. | ችሎታዎ ጥንካሬዎ ነው።",
  description:
    "The unified skilled-workforce and services marketplace of Ethiopia. Workers register free, employers hire verified talent, customers book trusted pros. Launching in Addis Ababa.",
  alternates: { canonical: "/" },
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [exp, slogans] = await Promise.all([getExperienceConfig(), getHeroSlogans()]);

  // Live stats — real numbers from the database only. Zero stays zero.
  const stats = await safeDb(async () => {
    const [workers, jobs, bookings, verified] = await Promise.all([
      prisma.workerProfile.count(),
      prisma.job.count({ where: { status: "PUBLISHED" } }),
      prisma.booking.count(),
      prisma.user.count({ where: { verificationLevel: { gte: 3 }, role: "WORKER" } }),
    ]);
    return { workers, jobs, bookings, verified };
  });

  const featuredJobs: FeaturedJob[] =
    (await safeDb(() =>
      prisma.job.findMany({
        where: { status: "PUBLISHED" },
        orderBy: { createdAt: "desc" },
        take: 4,
        include: { org: true, category: true },
      }),
    ))?.map((j) => ({
      id: j.id,
      title: j.title,
      org: j.org?.name ?? "Private employer",
      category: j.category.nameEn,
      subCity: j.subCity,
      payMin: j.payMin,
      payMax: j.payMax,
      payPeriod: j.payPeriod,
      jobType: j.jobType,
      isSample: j.isSample,
    })) ?? [];

  const featuredWorkers: FeaturedWorker[] =
    (await safeDb(() =>
      prisma.workerProfile.findMany({
        where: { user: { isActive: true } },
        orderBy: { updatedAt: "desc" },
        take: 4,
        include: { user: true },
      }),
    ))?.map((w) => ({
      id: w.id,
      name: w.user.name,
      headline: w.headline ?? "Skilled worker",
      subCity: w.subCity,
      experienceYears: w.experienceYears,
      level: w.user.verificationLevel,
      isSample: w.user.isSample,
    })) ?? [];

  return (
    <HomeClient
      dbReady={isDbConfigured()}
      demoData={flags.seedDemoData}
      stats={stats ?? { workers: 0, jobs: 0, bookings: 0, verified: 0 }}
      featuredJobs={featuredJobs}
      featuredWorkers={featuredWorkers}
      exp={exp}
      slogans={slogans}
    />
  );
}
