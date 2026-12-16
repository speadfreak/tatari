import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, BookOpenCheck, HardHat, ShieldAlert } from "lucide-react";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Card, EmptyState } from "@/components/ui/primitives";
import { SAFETY_DISCLAIMER_AM, SAFETY_DISCLAIMER_EN } from "@/lib/safety/content";
import { TaglineBand } from "@/components/site/tagline-band";
import { getSectionTaglines } from "@/lib/experience";

export const metadata: Metadata = {
  title: "Safety training",
  description:
    "Free, bilingual safety courses for Ethiopian construction workers: site basics, working at height, electrical and tools. Learn, then practice daily.",
  alternates: { canonical: "/safety" },
};

export const dynamic = "force-dynamic";

export default async function SafetyPage() {
  const locale = await getLocale();
  const d = getDictionary(locale);
  const am = locale === "am";
  const user = await getSessionUser();
  const taglines = await getSectionTaglines();

  const courses = await safeDb(() =>
    prisma.safetyCourse.findMany({
      where: { published: true },
      orderBy: [{ level: "asc" }, { minutes: "asc" }],
      select: { id: true, slug: true, titleEn: true, titleAm: true, summaryEn: true, summaryAm: true, level: true, minutes: true, lessons: { select: { id: true } } },
    }),
  );

  const myEnrollments = user
    ? await safeDb(() =>
        prisma.safetyEnrollment.findMany({
          where: { userId: user.id },
          select: { courseId: true, status: true },
        }),
      )
    : [];
  const enrolledIds = new Set((myEnrollments ?? []).filter((e) => e.status === "COMPLETED").map((e) => e.courseId));

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-4xl text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-green/40 bg-green-soft px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-green">
          <HardHat className="size-3.5" aria-hidden="true" /> {d.safety.badge}
        </span>
        <h1 className="mt-5 font-display text-balance text-4xl font-bold sm:text-6xl">
          {d.safety.title} <span className="text-gold">· ደህንነት</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{d.safety.subtitle}</p>
        <div className="mt-1 flex justify-center"><TaglineBand tagline={taglines.verified} /></div>
      </section>

      <section className="mx-auto mt-14 max-w-6xl">
        <h2 className="font-display text-2xl font-bold">{d.safety.coursesTitle}</h2>
        <p className="mt-1 text-sm text-muted">{d.safety.coursesNote}</p>
        {(courses ?? []).length === 0 ? (
          <div className="mt-4">
            <EmptyState title={d.safety.noCoursesTitle} body={d.safety.noCoursesBody} />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(courses ?? []).map((c) => (
              <Card key={c.slug} className="p-5">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-bold uppercase text-muted">{c.level}</span>
                  <span className="text-xs text-muted">{c.minutes} min · {c.lessons.length} {d.safety.lessons}</span>
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold">{am ? c.titleAm : c.titleEn}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{am ? c.summaryAm : c.summaryEn}</p>
                <div className="mt-4 flex items-center gap-2">
                  <Link href={`/safety/${c.slug}`} className="rounded-xl bg-gold px-4 py-2 text-sm font-semibold text-black">
                    {enrolledIds.has(c.id) ? d.safety.completed : d.safety.startCourse}
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto mt-12 grid max-w-6xl gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <AlertTriangle className="size-5 text-red" aria-hidden="true" />
          <h3 className="mt-3 font-display font-semibold">{d.safety.emergencyTitle}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{d.safety.emergencyBody}</p>
        </Card>
        <Card className="p-5">
          <ShieldAlert className="size-5 text-gold" aria-hidden="true" />
          <h3 className="mt-3 font-display font-semibold">{d.safety.reportTitle}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted">{d.safety.reportBody}</p>
          <Link href="/app/safety" className="mt-3 inline-block rounded-xl border border-black/15 px-4 py-2 text-sm font-semibold">
            {d.safety.reportCta}
          </Link>
        </Card>
      </section>

      <section className="mx-auto mt-8 max-w-3xl">
        <Card className="p-5">
          <BookOpenCheck className="size-5 text-green" aria-hidden="true" />
          <p className="mt-3 text-xs leading-relaxed text-muted">{am ? SAFETY_DISCLAIMER_AM : SAFETY_DISCLAIMER_EN}</p>
        </Card>
      </section>
    </div>
  );
}
