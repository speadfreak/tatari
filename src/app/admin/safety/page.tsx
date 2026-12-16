import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { Card } from "@/components/ui/primitives";
import { IncidentReviewRow, PartnerForm, PartnerRow, CoursePublishRow } from "@/components/admin/safety-admin";
import { getDictionary } from "@/lib/i18n/dict-server";
import { getLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export default async function AdminSafetyPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=admin");
  if (!can(user.role, "admin.moderate")) redirect("/admin");
  const d = getDictionary(await getLocale());

  const [incidents, partners, courses, referralCount] = await Promise.all([
    safeDb(() =>
      prisma.incidentReport.findMany({
        orderBy: [{ severity: "asc" }, { createdAt: "desc" }],
        take: 30,
        select: { id: true, siteNote: true, severity: true, category: true, status: true, occurredAt: true, description: true, resolutionNote: true, reporter: { select: { name: true } } },
      }),
    ),
    safeDb(() =>
      prisma.insurancePartner.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, name: true, servicesNote: true, areasNote: true, contactNote: true, active: true, agreementRef: true, _count: { select: { referrals: true } } } }),
    ),
    safeDb(() => prisma.safetyCourse.findMany({ orderBy: { slug: "asc" }, select: { slug: true, titleEn: true, published: true, _count: { select: { enrollments: true } } } })),
    safeDb(() => prisma.insuranceReferral.count()),
  ]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Safety & Insurance ops</h1>
        <p className="mt-1 text-sm text-muted">Incident review, insurance partners (referrals only — Tatari does not provide insurance) and the training library.</p>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Open incidents" value={String((incidents ?? []).filter((i) => i.status === "OPEN").length)} />
        <Stat label="Critical/High" value={String((incidents ?? []).filter((i) => ["HIGH", "CRITICAL"].includes(i.severity)).length)} />
        <Stat label="Partners" value={String(partners?.length ?? 0)} />
        <Stat label="Referrals (total)" value={String(referralCount ?? 0)} />
      </section>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Incidents</h2>
        <div className="mt-4 grid gap-4">
          {(incidents ?? []).length === 0 ? (
            <p className="text-sm text-muted">No incidents reported — honest empty state.</p>
          ) : (
            (incidents ?? []).map((i) => <IncidentReviewRow key={i.id} incident={{ ...i, occurredAt: new Date(i.occurredAt) }} />)
          )}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Insurance partners</h2>
        <p className="mt-1 text-xs text-muted">Directory entries only. A partner must have a signed agreement reference before activation. Referral data is minimal (kind + note) with explicit user consent.</p>
        <div className="mt-4 grid gap-3">
          {(partners ?? []).map((p) => (
            <PartnerRow key={p.id} partner={{ ...p, active: p.active }} />
          ))}
        </div>
        <div className="mt-6 border-t border-black/10 pt-5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-muted">Add partner</h3>
          <PartnerForm />
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-lg font-bold">Training library</h2>
        <p className="mt-1 text-xs text-muted">{d.safety.coursesNote}</p>
        <div className="mt-4 grid gap-2">
          {(courses ?? []).map((c) => (
            <CoursePublishRow key={c.slug} slug={c.slug} title={c.titleEn} published={c.published} enrollments={c._count.enrollments} />
          ))}
        </div>
      </Card>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-black/10 p-4">
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold">{value}</p>
    </div>
  );
}
