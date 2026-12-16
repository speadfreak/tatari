import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { requireDashboardUser } from "../../guard";
import { Badge, Card, EmptyState, Input, Label, Button, Textarea } from "@/components/ui/primitives";
import { ActionForm } from "@/components/app/wm/action-form";
import { createProjectAction, upsertWageRateAction } from "@/actions/work-manager";
import { formatDate, formatMoney } from "@/lib/utils";
import Link from "next/link";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Work Manager — Tatari",
  description: "Projects, crews, attendance and payroll records. Tatari records payments, it does not move money.",
};

export default async function WorkManagerHome() {
  const user = await requireDashboardUser(["EMPLOYER_OWNER"]);
  const dbReady = isDbConfigured();

  const projects = dbReady
    ? await safeDb(() =>
        prisma.project.findMany({
          where: { ownerId: user.id },
          orderBy: { createdAt: "desc" },
          select: {
            id: true, name: true, subCity: true, status: true, createdAt: true,
            _count: { select: { crews: true, tasks: true, issues: true } },
          },
        }),
      )
    : [];
  const rates = dbReady
    ? await safeDb(() =>
        prisma.wageRate.findMany({ where: { ownerId: user.id, active: true }, orderBy: { createdAt: "desc" } }),
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold">Work Manager</h1>
          <p className="mt-1 text-sm text-muted">
            Run every site, every day — projects, crews, attendance and payroll records in one place.
          </p>
        </div>
        <div className="rounded-xl border border-gold/40 bg-gold-soft px-4 py-2 text-xs font-medium text-ink">
          Tatari records payments, it does not move money.
        </div>
      </div>

      {!dbReady && (
        <Card>
          <p className="text-sm text-muted">Database not configured in this environment — records cannot be saved. Nothing is faked.</p>
        </Card>
      )}

      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-base font-semibold">Projects</h2>
          {(projects ?? []).length === 0 ? (
            <EmptyState title="No projects yet" body="Create your first project to organize crews, attendance and payroll records — all honest, all real." />
          ) : (
            <ul className="mt-3 space-y-2">
              {(projects ?? []).map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/app/business/work/${p.id}`}
                    className="block rounded-xl border border-line p-3 transition-colors hover:border-gold/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{p.name}</span>
                      <Badge tone={p.status === "ACTIVE" ? "green" : p.status === "DONE" ? "muted" : "gold"}>{p.status}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      {p.subCity ?? "Addis Ababa"} • {p._count.crews} crews • {p._count.tasks} tasks • {p._count.issues} open issues
                    </p>
                    <p className="text-[11px] text-muted">created {formatDate(p.createdAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="font-display text-base font-semibold">New project</h2>
          <ActionForm action={createProjectAction} className="mt-3 space-y-3" successText="Project created." resetOnSuccess>
            <div>
              <Label htmlFor="p-name">Project name</Label>
              <Input id="p-name" name="name" required minLength={2} maxLength={120} placeholder="e.g. Bole ScS apartment finishing" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="p-client">Client (optional)</Label>
                <Input id="p-client" name="client" maxLength={120} />
              </div>
              <div>
                <Label htmlFor="p-subcity">Sub-city</Label>
                <Input id="p-subcity" name="subCity" maxLength={60} placeholder="Bole" />
              </div>
            </div>
            <div>
              <Label htmlFor="p-addr">Address note (never exact GPS)</Label>
              <Input id="p-addr" name="addressNote" maxLength={300} placeholder="Directions workers can read" />
            </div>
            <div>
              <Label htmlFor="p-budget">Budget notes (private to you)</Label>
              <Textarea id="p-budget" name="budgetNotes" rows={2} maxLength={2000} placeholder="Labor budget, phases, constraints — never shown to workers" />
            </div>
            <Button type="submit" size="sm">Create project</Button>
          </ActionForm>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-base font-semibold">Wage rates</h2>
          <p className="mt-1 text-xs text-muted">
            You set every rate — Tatari never invents pay amounts. Overtime rules are yours to configure.
          </p>
          {(rates ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-muted">No wage rates yet — payroll calculation needs at least one.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {(rates ?? []).map((r) => (
                <li key={r.id} className="flex items-center justify-between rounded-xl border border-line px-3 py-2">
                  <span>
                    {r.name} <span className="text-xs text-muted">({r.wageType})</span>
                  </span>
                  <span className="font-medium text-gold">{formatMoney(r.amount, r.currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="font-display text-base font-semibold">New wage rate</h2>
          <ActionForm action={upsertWageRateAction} className="mt-3 space-y-3" successText="Wage rate saved." resetOnSuccess>
            <div>
              <Label htmlFor="wr-name">Name</Label>
              <Input id="wr-name" name="name" required maxLength={80} placeholder="e.g. Mason — daily" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="wr-type">Type</Label>
                <select id="wr-type" name="wageType" className="w-full rounded-xl border border-line bg-transparent px-3 py-2 text-sm" defaultValue="DAILY">
                  <option value="HOURLY">Hourly</option>
                  <option value="DAILY">Daily</option>
                  <option value="PIECE">Piece-rate</option>
                  <option value="FIXED">Fixed</option>
                </select>
              </div>
              <div>
                <Label htmlFor="wr-amount">Amount (ETB)</Label>
                <Input id="wr-amount" name="amount" type="number" min="1" step="0.01" required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="wr-otm">Overtime multiplier</Label>
                <Input id="wr-otm" name="otMultiplier" type="number" min="1" step="0.1" defaultValue="1.5" />
              </div>
              <div>
                <Label htmlFor="wr-otah">Overtime after (hours)</Label>
                <Input id="wr-otah" name="otAfterHours" type="number" min="0" step="0.5" defaultValue="8" />
              </div>
            </div>
            <Button type="submit" size="sm">Save wage rate</Button>
          </ActionForm>
        </Card>
      </section>
    </div>
  );
}
