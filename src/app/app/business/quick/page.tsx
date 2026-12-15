import Link from "next/link";
import { prisma, safeDb } from "@/lib/db";
import { requireDashboardUser } from "../../guard";
import { QuickPostForm } from "@/components/app/quick/quick-post-form";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { Countdown } from "@/components/app/quick/worker-controls";
import { formatMoney } from "@/lib/utils";
import { getDictionary } from "@/lib/i18n/dict-server";
import { getLocale } from "@/lib/i18n/server";
import { getQuickJobConfig } from "@/lib/quick-jobs/config";
import { getUrgencyFeeConfig, estimateJobValueEtb, computeUrgencyFee } from "@/lib/fees";

export const dynamic = "force-dynamic";

export default async function EmployerQuickJobsPage() {
  const user = await requireDashboardUser(["EMPLOYER_OWNER", "CUSTOMER"]);
  const locale = await getLocale();
  const d = getDictionary(locale);
  const cfg = await getQuickJobConfig();

  const categories = await prisma.category.findMany({ where: { active: true }, orderBy: { order: "asc" } });

  // Verification gate (config-driven) — explained honestly, never a silent block.
  const canPost = user.verificationLevel >= cfg.postMinVerification;

  // Urgency fee preview — real config, shown before submit.
  const feeCfg = await getUrgencyFeeConfig();
  const sampleValue = estimateJobValueEtb({ payAmount: 450, payPeriod: "HOUR", workersNeeded: 1, durationHours: 8 });
  const sampleFee = computeUrgencyFee(sampleValue, feeCfg);

  const myJobs = await safeDb(() =>
    prisma.quickJob.findMany({
      where: { postedById: user.id },
      orderBy: { createdAt: "desc" },
      take: 15,
      include: {
        category: { select: { slug: true, nameEn: true, nameAm: true, icon: true } },
        claims: { select: { id: true, status: true } },
      },
    }),
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">{d.quickJobs.employer.title}</h1>
        <p className="mt-1 text-sm text-muted">{d.quickJobs.employer.subtitle}</p>
      </header>

      {!canPost ? (
        <Card className="p-5">
          <p className="text-sm font-semibold text-gold">{d.quickJobs.employer.verificationGate}</p>
          <p className="mt-1 text-sm text-muted">
            {d.quickJobs.employer.verificationGateBody.replace("{n}", String(cfg.postMinVerification))}
          </p>
          <Link href="/app/business/settings" className="mt-3 inline-block text-sm font-medium text-gold hover:underline">
            {d.quickJobs.employer.verificationGateCta}
          </Link>
        </Card>
      ) : (
        <QuickPostForm
          categories={categories.map((c) => ({ id: c.id, slug: c.slug, nameEn: c.nameEn, nameAm: c.nameAm, icon: c.icon }))}
          feePreview={
            sampleFee.enabled
              ? d.quickJobs.fee.line.replace("{fee}", String(sampleFee.feeEtb))
              : d.quickJobs.fee.disabled
          }
        />
      )}

      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">{d.quickJobs.employer.myJobs}</h2>
        <div className="space-y-2">
          {(myJobs ?? []).map((j) => {
            const claimed = j.claims.filter((c) => c.status === "CLAIMED").length;
            const confirmed = j.claims.filter((c) => c.status === "CONFIRMED").length;
            return (
              <Link key={j.id} href={`/app/business/quick/${j.id}`} className="block">
                <Card className="flex items-center justify-between gap-3 p-3.5 transition-colors hover:border-gold/40">
                  <div>
                    <p className="text-sm font-medium">
                      <span aria-hidden="true">{j.category.icon}</span>{" "}
                      {locale === "am" ? j.category.nameAm : j.category.nameEn} × {j.workersNeeded}
                      {j.note ? ` — ${j.note.slice(0, 40)}` : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {formatMoney(j.payAmount)} {d.quickJobs.pay[j.payPeriod as "HOUR"] ?? j.payPeriod} · {j.subCity ?? j.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {(j.status === "OPEN" || j.status === "CLAIMING") && j.claimingUntil && (
                      <Countdown until={j.claimingUntil.toISOString()} expiredLabel={d.quickJobs.windowClosed} />
                    )}
                    <Badge tone="muted">{d.quickJobs.claims.replace("{c}", String(claimed)).replace("{f}", String(confirmed))}</Badge>
                    <Badge tone={j.status === "CONFIRMED" || j.status === "COMPLETED" ? "green" : j.status === "EXPIRED" || j.status.startsWith("CANCELLED") ? "muted" : "gold"}>
                      {j.status}
                    </Badge>
                  </div>
                </Card>
              </Link>
            );
          })}
          {(myJobs ?? []).length === 0 && <EmptyState title={d.quickJobs.employer.noJobs} body={d.quickJobs.employer.noJobsBody} />}
        </div>
      </section>
    </div>
  );
}
