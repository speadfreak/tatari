import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Card } from "@/components/ui/primitives";
import { SAFETY_DISCLAIMER_AM, SAFETY_DISCLAIMER_EN } from "@/lib/safety/content";
import { CourseReader } from "@/components/app/safety-reader";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = await prisma.safetyCourse
    .findUnique({ where: { slug }, select: { titleEn: true, titleAm: true, summaryEn: true } })
    .catch(() => null);
  if (!course) return { title: "Safety course" };
  return { title: `${course.titleEn} · ${course.titleAm}`, description: course.summaryEn, alternates: { canonical: `/safety/${slug}` } };
}

export const dynamic = "force-dynamic";

export default async function CoursePage({ params }: Props) {
  const { slug } = await params;
  const d = getDictionary(await getLocale());
  const am = (await getLocale()) === "am";
  const user = await getSessionUser();

  const course = await safeDb(() =>
    prisma.safetyCourse.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        titleEn: true,
        titleAm: true,
        summaryEn: true,
        summaryAm: true,
        published: true,
        lessons: { orderBy: { orderIdx: "asc" }, select: { id: true, orderIdx: true, titleEn: true, titleAm: true, bodyEn: true, bodyAm: true } },
      },
    }),
  );
  if (!course || !course.published) notFound();

  const enrollment = user
    ? await safeDb(() =>
        prisma.safetyEnrollment.findUnique({
          where: { courseId_userId: { courseId: course.id, userId: user.id } },
          select: { id: true, lastLessonIdx: true, status: true },
        }),
      )
    : null;

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-3xl">
        <Link href="/safety" className="text-sm font-semibold text-gold hover:underline">← {d.safety.title}</Link>
        <h1 className="mt-3 font-display text-4xl font-bold">{am ? course.titleAm : course.titleEn}</h1>
        <p className="mt-3 text-lg text-muted">{am ? course.summaryAm : course.summaryEn}</p>
      </section>

      <section className="mx-auto mt-8 max-w-3xl">
        <CourseReader
          courseId={course.id}
          lessons={course.lessons.map((l) => ({ idx: l.orderIdx, title: am ? l.titleAm : l.titleEn, body: am ? l.bodyAm : l.bodyEn }))}
          initialLastIdx={enrollment?.lastLessonIdx ?? -1}
          initialCompleted={enrollment?.status === "COMPLETED"}
        />
      </section>

      <section className="mx-auto mt-8 max-w-3xl">
        <Card className="p-5">
          <p className="text-xs leading-relaxed text-muted">{am ? SAFETY_DISCLAIMER_AM : SAFETY_DISCLAIMER_EN}</p>
        </Card>
      </section>
    </div>
  );
}
