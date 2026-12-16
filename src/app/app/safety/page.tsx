import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { Card, EmptyState } from "@/components/ui/primitives";
import { IncidentForm, IncidentList } from "@/components/app/safety-forms";
import { SAFETY_DISCLAIMER_AM, SAFETY_DISCLAIMER_EN } from "@/lib/safety/content";

export const dynamic = "force-dynamic";

export default async function AppSafetyPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/app/safety");
  const d = getDictionary(await getLocale());
  const am = (await getLocale()) === "am";

  const [enrollments, incidents, projects] = await Promise.all([
    safeDb(() =>
      prisma.safetyEnrollment.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        select: { id: true, status: true, completedAt: true, lastLessonIdx: true, course: { select: { titleEn: true, titleAm: true, minutes: true } } },
      }),
    ),
    safeDb(() =>
      prisma.incidentReport.findMany({
        where: { reportedById: user.id },
        orderBy: { createdAt: "desc" },
        take: 15,
        select: { id: true, siteNote: true, severity: true, category: true, status: true, occurredAt: true, description: true, resolutionNote: true },
      }),
    ),
    safeDb(() =>
      prisma.project.findMany({ where: { ownerId: user.id }, select: { id: true, name: true }, orderBy: { updatedAt: "desc" }, take: 20 }),
    ),
  ]);

  return (
    <div className="px-4 pb-24 pt-24 sm:px-6">
      <header className="mx-auto max-w-5xl">
        <h1 className="font-display text-3xl font-bold">{d.safety.appTitle}</h1>
        <p className="mt-1 text-sm text-muted">{d.safety.appSubtitle}</p>
      </header>

      <section className="mx-auto mt-8 max-w-5xl grid gap-4 sm:grid-cols-2">
        {(enrollments ?? []).length === 0 ? (
          <EmptyState title={d.safety.noEnrollmentsTitle} body={d.safety.noEnrollmentsBody} />
        ) : (
          (enrollments ?? []).map((e) => (
            <Card key={e.id} className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-semibold">{am ? e.course.titleAm : e.course.titleEn}</h2>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${e.status === "COMPLETED" ? "bg-green-soft text-green" : "bg-black/5 text-muted"}`}>
                  {e.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted">
                {e.course.minutes} min · lesson {e.lastLessonIdx + 1}
                {e.completedAt ? ` · ${new Date(e.completedAt).toISOString().slice(0, 10)}` : ""}
              </p>
              <p className="mt-2 text-[11px] leading-relaxed text-muted/80">{am ? SAFETY_DISCLAIMER_AM : SAFETY_DISCLAIMER_EN}</p>
            </Card>
          ))
        )}
      </section>

      <section className="mx-auto mt-10 max-w-5xl">
        <Card className="p-5">
          <h2 className="font-display text-lg font-bold">{d.safety.reportIncidentTitle}</h2>
          <p className="mt-1 text-xs text-muted">{d.safety.reportIncidentNote}</p>
          <IncidentForm projects={projects ?? []} />
        </Card>
      </section>

      <section className="mx-auto mt-10 max-w-5xl">
        <h2 className="font-display text-lg font-bold">{d.safety.myIncidentsTitle}</h2>
        <div className="mt-3">
          <IncidentList incidents={incidents ?? []} labels={{ open: d.safety.statusOpen, underReview: d.safety.statusUnderReview, resolved: d.safety.statusResolved }} />
        </div>
      </section>
    </div>
  );
}
