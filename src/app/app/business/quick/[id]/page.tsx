import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, safeDb } from "@/lib/db";
import { requireDashboardUser } from "../../../guard";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { Countdown } from "@/components/app/quick/worker-controls";
import { EmployerJobActions, ClaimRowActions } from "@/components/app/quick/actions";
import { formatMoney } from "@/lib/utils";
import { getDictionary } from "@/lib/i18n/dict-server";
import { getLocale } from "@/lib/i18n/server";
import { MatchDisclaimer } from "@/components/site/shared";

export const dynamic = "force-dynamic";

export default async function QuickJobLiveScreen({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireDashboardUser(["EMPLOYER_OWNER", "CUSTOMER"]);
  const locale = await getLocale();
  const d = getDictionary(locale);

  const job = await safeDb(() =>
    prisma.quickJob.findUnique({
      where: { id },
      include: {
        category: { select: { slug: true, nameEn: true, nameAm: true, icon: true } },
        claims: {
          orderBy: [{ status: "asc" }, { matchScore: "desc" }],
          include: {
            worker: { select: { id: true, name: true, verificationLevel: true, createdAt: true } },
            agent: { select: { name: true } },
          },
        },
        payments: { select: { id: true, workerId: true, status: true, amountEtb: true } },
      },
    }),
  );
  if (!job) notFound();
  if (job.postedById !== user.id) notFound(); // object-level authorization

  const statusTone =
    job.status === "CONFIRMED" || job.status === "COMPLETED" || job.status === "REVIEWED"
      ? "green"
      : job.status === "OPEN" || job.status === "CLAIMING"
        ? "gold"
        : "muted";

  return (
    <div className="space-y-6">
      <div>
        <Link href="/app/business/quick" className="text-xs text-muted hover:text-gold">← {d.quickJobs.employer.myJobs}</Link>
        <h1 className="mt-2 font-display text-2xl font-bold">
          <span aria-hidden="true">{job.category.icon}</span> {locale === "am" ? job.category.nameAm : job.category.nameEn} × {job.workersNeeded}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge tone={statusTone}>{job.status}</Badge>
          <span className="text-sm font-bold text-gold">{formatMoney(job.payAmount)} {d.quickJobs.pay[job.payPeriod as "HOUR"] ?? job.payPeriod}</span>
          <span className="text-xs text-muted">{job.subCity ?? job.city}{job.woreda ? ` · ${job.woreda}` : ""}</span>
          {job.claimingUntil && (job.status === "OPEN" || job.status === "CLAIMING") && (
            <Countdown until={job.claimingUntil.toISOString()} expiredLabel={d.quickJobs.windowClosed} />
          )}
        </div>
        {job.note && <p className="mt-3 text-sm text-muted">{job.note}</p>}
        {job.safetyNotes && (
          <p className="mt-2 rounded-lg border border-line bg-surface-2/60 px-3 py-2 text-xs">
            <span className="font-semibold">{d.quickJobs.form.safety}:</span> {job.safetyNotes}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <EmployerJobActions jobId={job.id} status={job.status} autoConfirm={job.autoConfirm} />
      </div>

      {/* After confirmation: share the exact location honestly */}
      {job.status !== "OPEN" && job.status !== "CLAIMING" && (
        <Card className="p-4">
          <p className="text-xs font-semibold text-gold">{d.quickJobs.sharedLocation.title}</p>
          <p className="mt-1 text-sm">
            {job.subCity ?? job.city}{job.woreda ? ` · Woreda ${job.woreda}` : ""}
          </p>
          {job.approxLat != null && job.approxLng != null && (
            <a
              className="mt-2 inline-block text-xs font-medium text-gold hover:underline"
              href={`https://www.google.com/maps?q=${job.approxLat},${job.approxLng}`}
              target="_blank"
              rel="noreferrer"
            >
              {d.quickJobs.sharedLocation.openMaps}
            </a>
          )}
          <p className="mt-2 text-[11px] text-muted">{d.quickJobs.sharedLocation.note}</p>
        </Card>
      )}

      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">
          {d.quickJobs.employer.claimants.replace("{n}", String(job.claims.filter((c) => c.status === "CLAIMED").length))}
        </h2>
        <div className="space-y-3">
          {job.claims.length === 0 && (
            <EmptyState title={d.quickJobs.employer.noClaimsTitle} body={d.quickJobs.employer.noClaimsBody} />
          )}
          {job.claims.map((c, idx) => {
            const reasons = (() => {
              try {
                return (JSON.parse(c.matchReasons ?? "[]") as string[]).slice(0, 3);
              } catch {
                return [];
              }
            })();
            return (
              <Card key={c.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      {idx === 0 && c.status === "CLAIMED" && <span className="text-gold">★ </span>}
                      {c.worker.name}
                      <span className="ml-2 text-xs text-muted">{d.trust.levelShort.replace("{n}", String(c.worker.verificationLevel))}</span>
                    </p>
                    {c.onBehalfOfId && c.agent && (
                      <p className="mt-0.5 text-xs text-gold">{d.quickJobs.agentClaimLine.replace("{a}", c.agent.name)}</p>
                    )}
                    <p className="mt-1 text-xs text-muted">
                      {d.quickJobs.matchScore.replace("{s}", String(Math.round(c.matchScore)))}
                      {c.distanceKm != null ? ` · ${c.distanceKm} km` : ""}
                    </p>
                    {reasons.length > 0 && (
                      <p className="mt-1.5 text-xs text-muted">
                        <span className="font-semibold text-gold">{d.quickJobs.why}:</span> {reasons.map(renderReason).join(" · ")}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Badge tone={c.status === "CONFIRMED" ? "green" : c.status === "CLAIMED" ? "gold" : "muted"}>{c.status}</Badge>
                    <ClaimRowActions jobId={job.id} claimId={c.id} status={c.status} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
        <MatchDisclaimer className="mt-4" />
      </section>

      {job.payments.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">{d.quickJobs.pay.section}</h2>
          <div className="space-y-2">
            {job.payments.map((p) => (
              <Card key={p.id} className="flex items-center justify-between gap-3 p-3.5">
                <p className="text-sm font-medium">{formatMoney(p.amountEtb)}</p>
                <Badge tone={p.status === "CONFIRMED" ? "green" : "gold"}>
                  {p.status === "CONFIRMED" ? d.quickJobs.pay.confirmedByBoth : d.quickJobs.pay.awaitingWorker}
                </Badge>
              </Card>
            ))}
            <p className="text-[11px] text-muted">{d.quickJobs.pay.honestNote}</p>
          </div>
        </section>
      )}
    </div>
  );
}

function renderReason(reason: string): string {
  const [key, ...params] = reason.split(":");
  const dict = reasonDict[key];
  if (!dict) return key;
  return params.reduce((acc, v, i) => acc.replace(`{${i}}`, v), dict);
}

/** Reason keys are locale-independent; params render with the EN dictionary. */
const reasonDict: Record<string, string> = (() => {
  const d = getDictionary("en") as unknown as Record<string, Record<string, unknown>>;
  return ((d.quickJobs as { reasons?: Record<string, string> } | undefined)?.reasons ?? {});
})();
