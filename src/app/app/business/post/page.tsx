import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { requireDashboardUser } from "../../guard";
import { JobForm } from "@/components/app/job-form";
import { Card, EmptyState } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function PostJobPage() {
  await requireDashboardUser(["EMPLOYER_OWNER"]);
  const categories = (await safeDb(() => prisma.category.findMany({ where: { active: true }, orderBy: { order: "asc" } }))) ?? [];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <Card>
        <h2 className="mb-5 font-display text-lg font-semibold">Post a job</h2>
        {!isDbConfigured() || categories.length === 0 ? (
          <EmptyState
            title="Connect the database first"
            body="Categories load from the database. Add DATABASE_URL and run the seed to enable job posting."
          />
        ) : (
          <JobForm categories={categories.map((c) => ({ id: c.id, name: c.nameEn }))} />
        )}
      </Card>
      <div className="space-y-4">
        <Card>
          <p className="text-sm font-semibold">Anti-exploitation rules</p>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted">
            <li>• Never charge workers any fee — upfront fees are prohibited and reported.</li>
            <li>• Pay and terms must match what you actually offer (no bait-and-switch).</li>
            <li>• Include safety notes for on-site work.</li>
            <li>• Bulk hiring (10+ workers) requires employer verification.</li>
          </ul>
        </Card>
        <Card>
          <p className="text-sm font-semibold">Skills Checks</p>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            After shortlisting, request a practical trial, scenario quiz or portfolio review. Results become records on the worker's profile — never vague claims.
          </p>
        </Card>
      </div>
    </div>
  );
}
