import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { projectCan, type ProjectRole } from "@/lib/work-manager/access";
import { Badge, Card, EmptyState, Input, Label, Button, Textarea } from "@/components/ui/primitives";
import { ActionForm, ActionButtonForm } from "@/components/app/wm/action-form";
import {
  createCrewAction,
  addCrewMemberAction,
  deactivateCrewMemberAction,
  foremanMarkAttendanceAction,
  editAttendanceAction,
  createTaskAction,
  updateTaskAction,
  createWorkLogAction,
  createIssueAction,
  resolveIssueAction,
  createPayrollPeriodAction,
  computePayrollPeriodAction,
  approvePayrollEntryAction,
  createAdvanceAction,
  createDeductionAction,
  generateDailyReportAction,
} from "@/actions/work-manager";
import { formatDate, formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

const TABS = ["overview", "crew", "attendance", "tasks", "payroll", "issues"] as const;
type Tab = (typeof TABS)[number];

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const user = await getSessionUser();
  if (!user) redirect("/login?next=app");
  if (!isDbConfigured()) redirect("/app/business/work");

  const project = await safeDb(() =>
    prisma.project.findUnique({
      where: { id },
      select: { id: true, ownerId: true, name: true, client: true, subCity: true, addressNote: true, status: true, budgetNotes: true },
    }),
  );
  if (!project) notFound();

  const membership = await safeDb(() =>
    prisma.projectMember.findUnique({ where: { projectId_userId: { projectId: id, userId: user.id } }, select: { projectRole: true } }),
  );
  const role: ProjectRole | null = project.ownerId === user.id ? "OWNER" : ((membership?.projectRole as ProjectRole) ?? null);
  if (!role) redirect("/app/business/work");
  const tab = (TABS.includes((sp.tab ?? "overview") as Tab) ? (sp.tab as Tab) : "overview") as Tab;

  const activeMembers = await safeDb(() =>
    prisma.crewMember.findMany({
      where: { active: true, crew: { projectId: id } },
      include: { user: { select: { name: true } }, crew: { select: { name: true } } },
    }),
  );
  const can = (p: Parameters<typeof projectCan>[1]) => projectCan(role, p);

  return (
    <div className="space-y-5">
      <div>
        <Link href="/app/business/work" className="text-xs text-muted hover:text-gold">
          ← All projects
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-xl font-bold">{project.name}</h1>
          <Badge tone={project.status === "ACTIVE" ? "green" : project.status === "DONE" ? "muted" : "gold"}>{project.status}</Badge>
          <Badge tone="muted">{role}</Badge>
        </div>
        <p className="mt-1 text-xs text-muted">
          {[project.client, project.subCity, project.addressNote].filter(Boolean).join(" • ") || "Addis Ababa"}
        </p>
      </div>

      <nav className="flex gap-1 overflow-x-auto pb-1" aria-label="Project sections">
        {TABS.map((t) => (
          <Link
            key={t}
            href={`/app/business/work/${id}?tab=${t}`}
            aria-current={tab === t ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm ${
              tab === t ? "bg-gold font-semibold text-[#171105]" : "border border-line text-muted hover:border-gold/40"
            }`}
          >
            {t === "overview" ? "Overview" : t === "crew" ? "Crew" : t === "attendance" ? "Attendance" : t === "tasks" ? "Tasks" : t === "payroll" ? "Payroll" : "Issues"}
          </Link>
        ))}
      </nav>

      {tab === "overview" && <OverviewTab projectId={id} canView={can("project.view")} />}
      {tab === "crew" && <CrewTab projectId={id} project={project} members={activeMembers ?? []} canManage={can("crew.manage")} ownerId={project.ownerId} />}
      {tab === "attendance" && <AttendanceTab projectId={id} members={activeMembers ?? []} canMark={can("attendance.mark")} canEdit={can("attendance.edit")} date={sp.date} />}
      {tab === "tasks" && <TasksTab projectId={id} members={activeMembers ?? []} canManage={can("task.manage")} canLog={can("worklog.create")} />}
      {tab === "payroll" && <PayrollTab projectId={id} ownerId={project.ownerId} members={activeMembers ?? []} canManage={can("payroll.manage")} canApprove={can("payroll.approve")} periodId={sp.period} />}
      {tab === "issues" && <IssuesTab projectId={id} canManage={can("issue.manage")} isCrewWorker={(activeMembers ?? []).some((m) => m.user.name === user.name)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */

async function OverviewTab({ projectId, canView }: { projectId: string; canView: boolean }) {
  if (!canView) return <EmptyState title="Not allowed" body="Your project role cannot view the overview." />;
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
  const weekAgo = new Date(today.getTime() - 7 * 86_400_000);

  const members = await safeDb(() =>
    prisma.crewMember.count({ where: { active: true, crew: { projectId } } }),
  );
  const todayAttendance = await safeDb(() =>
    prisma.attendanceRecord.findMany({
      where: { shift: { projectId, date: today } },
      select: { status: true },
    }),
  );
  const hours7d = await safeDb(() =>
    prisma.workLog.aggregate({ where: { projectId, date: { gte: weekAgo } }, _sum: { hours: true } }),
  );
  const openIssues = await safeDb(() =>
    prisma.siteIssue.count({ where: { projectId, status: "OPEN" } }),
  );
  const latestReport = await safeDb(() =>
    prisma.dailyReport.findFirst({ where: { projectId }, orderBy: { date: "desc" } }),
  );
  const present = (todayAttendance ?? []).filter((a) => a.status === "PRESENT" || a.status === "LATE" || a.status === "HALF_DAY").length;
  const rate = (todayAttendance ?? []).length > 0 ? Math.round((present / (todayAttendance ?? []).length) * 100) : null;

  const report = latestReport ? (JSON.parse(latestReport.content) as { headcount: number; attendanceRate: number; hours: number; tasks: Array<{ title: string; progressPct: number }>; issues: Array<{ title: string; severity: string }> }) : null;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card><p className="text-xs uppercase tracking-widest text-muted">Crew today</p><p className="mt-1 font-display text-2xl font-bold">{members ?? 0}</p></Card>
        <Card><p className="text-xs uppercase tracking-widest text-muted">Attendance today</p><p className="mt-1 font-display text-2xl font-bold text-gold">{rate === null ? "—" : `${rate}%`}</p></Card>
        <Card><p className="text-xs uppercase tracking-widest text-muted">Hours (7 days)</p><p className="mt-1 font-display text-2xl font-bold">{hours7d?._sum.hours ?? 0}</p></Card>
        <Card><p className="text-xs uppercase tracking-widest text-muted">Open issues</p><p className="mt-1 font-display text-2xl font-bold">{openIssues ?? 0}</p></Card>
      </div>

      <Card>
        <h2 className="font-display text-base font-semibold">Daily report</h2>
        <p className="mt-1 text-xs text-muted">Generated from real records only — not AI, not a guarantee.</p>
        <ActionForm action={generateDailyReportAction} className="mt-3 flex flex-wrap items-end gap-3" successText="Report generated from today's records.">
          <input type="hidden" name="projectId" value={projectId} />
          <div>
            <Label htmlFor="rep-date">Date</Label>
            <Input id="rep-date" name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
          </div>
          <Button type="submit" size="sm">Generate</Button>
        </ActionForm>
        {report && (
          <div className="mt-4 rounded-xl border border-line p-4 text-sm">
            <p className="text-xs uppercase tracking-widest text-muted">Latest report</p>
            <p className="mt-1">
              Headcount {report.headcount} • Attendance {report.attendanceRate}% • Hours {report.hours}
            </p>
            {report.tasks.length > 0 && (
              <ul className="mt-2 list-disc ps-5 text-xs text-muted">
                {report.tasks.slice(0, 5).map((t) => (
                  <li key={t.title}>{t.title} — {t.progressPct}%</li>
                ))}
              </ul>
            )}
            {report.issues.length > 0 && (
              <p className="mt-2 text-xs text-red">Open issues: {report.issues.map((i) => i.title).join(", ")}</p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */

async function CrewTab({
  projectId,
  project,
  members,
  canManage,
  ownerId,
}: {
  projectId: string;
  project: { id: string; ownerId: string; name: string };
  members: Array<{ id: string; trade: string | null; crew: { name: string }; user: { name: true } | { name: string } }>;
  canManage: boolean;
  ownerId: string;
}) {
  const crews = await safeDb(() => prisma.crew.findMany({ where: { projectId }, select: { id: true, name: true } }));
  // Honest eligibility: only people with a CONFIRMED work relationship.
  const eligible = canManage
    ? await safeDb(() =>
        prisma.quickJobClaim.findMany({
          where: { status: "CONFIRMED", job: { OR: [{ postedById: ownerId }, { wmProjectId: projectId }] } },
          select: { worker: { select: { id: true, name: true } } },
          distinct: ["workerId"],
          take: 50,
        }),
      )
    : [];
  const eligibleWorkers = (eligible ?? []).map((e) => e.worker);
  void project;

  return (
    <div className="space-y-5">
      {!canManage && <p className="text-sm text-muted">Your role can view the crew but not change it.</p>}
      <Card>
        <h2 className="font-display text-base font-semibold">Crews</h2>
        <p className="mt-1 text-xs text-muted">Members come from people you actually hired — confirmed Quick Jobs. Tatari never invents workers.</p>
        <ul className="mt-3 space-y-3">
          {(crews ?? []).map((c) => {
            const inCrew = members.filter((m) => m.crew.name === c.name);
            return (
              <li key={c.id} className="rounded-xl border border-line p-3">
                <p className="font-medium">{c.name} <span className="text-xs text-muted">({inCrew.length} members)</span></p>
                <ul className="mt-2 space-y-1.5">
                  {inCrew.map((m) => (
                    <li key={m.id} className="flex items-center justify-between text-sm">
                      <span>{m.user.name} <span className="text-xs text-muted">{m.trade ?? ""}</span></span>
                      {canManage && (
                        <ActionButtonForm
                          action={deactivateCrewMemberAction}
                          hidden={{ crewMemberId: m.id }}
                          label="Remove"
                          className="text-xs text-muted underline hover:text-red"
                          confirmText={`Remove ${m.user.name} from ${c.name}?`}
                        />
                      )}
                    </li>
                  ))}
                  {inCrew.length === 0 && <li className="text-xs text-muted">Empty crew — add members below.</li>}
                </ul>
              </li>
            );
          })}
          {(crews ?? []).length === 0 && <li className="text-xs text-muted">No crews yet.</li>}
        </ul>
        {canManage && (
          <ActionForm action={createCrewAction} className="mt-4 flex flex-wrap items-end gap-3" successText="Crew created." resetOnSuccess>
            <input type="hidden" name="projectId" value={projectId} />
            <div>
              <Label htmlFor="crew-name">Crew name</Label>
              <Input id="crew-name" name="name" required minLength={2} maxLength={80} placeholder="e.g. Monday finishing crew" />
            </div>
            <Button type="submit" size="sm">Create crew</Button>
          </ActionForm>
        )}
      </Card>

      {canManage && (
        <Card>
          <h2 className="font-display text-base font-semibold">Add member</h2>
          {eligibleWorkers.length === 0 ? (
            <p className="mt-2 text-sm text-muted">
              No eligible workers yet — workers appear here after a confirmed Quick Job with you. Nothing is invented.
            </p>
          ) : (
            <ActionForm action={addCrewMemberAction} className="mt-3 space-y-3" successText="Member added.">
              <input type="hidden" name="projectId" value={projectId} />
              <div className="grid gap-3 md:grid-cols-3">
                <div>
                  <Label htmlFor="am-crew">Crew</Label>
                  <select id="am-crew" name="crewId" required className="w-full rounded-xl border border-line bg-transparent px-3 py-2 text-sm">
                    {(crews ?? []).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="am-user">Worker (confirmed history)</Label>
                  <select id="am-user" name="userId" required className="w-full rounded-xl border border-line bg-transparent px-3 py-2 text-sm">
                    {eligibleWorkers.map((w) => (
                      <option key={w.id} value={w.id}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="am-trade">Trade (optional)</Label>
                  <Input id="am-trade" name="trade" maxLength={60} placeholder="Mason" />
                </div>
              </div>
              <Button type="submit" size="sm">Add to crew</Button>
            </ActionForm>
          )}
        </Card>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

async function AttendanceTab({
  projectId,
  members,
  canMark,
  canEdit,
  date,
}: {
  projectId: string;
  members: Array<{ id: string; user: { name: string }; crew: { name: string } }>;
  canMark: boolean;
  canEdit: boolean;
  date?: string;
}) {
  const day = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date().toISOString().slice(0, 10);
  const dayDate = new Date(`${day}T00:00:00.000Z`);
  const records = await safeDb(() =>
    prisma.attendanceRecord.findMany({
      where: { shift: { projectId, date: dayDate } },
      include: { crewMember: { include: { user: { select: { name: true } } } } },
    }),
  );
  const byMember = new Map((records ?? []).map((r) => [r.crewMemberId, r]));

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">Attendance — {day}</h2>
            <p className="mt-1 text-xs text-muted">Foreman-marked for workers without smartphones. Every edit needs a reason and is audit-logged.</p>
          </div>
          <form method="get" action="" className="flex items-end gap-2">
            <input type="hidden" name="tab" value="attendance" />
            <div>
              <Label htmlFor="att-date">Date</Label>
              <Input id="att-date" name="date" type="date" defaultValue={day} />
            </div>
            <Button type="submit" size="sm" variant="outline">Load</Button>
          </form>
        </div>
        <ul className="mt-4 space-y-2">
          {members.map((m) => {
            const rec = byMember.get(m.id);
            return (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
                <span className="text-sm">
                  {m.user.name} <span className="text-xs text-muted">({m.crew.name})</span>
                </span>
                <span className="flex items-center gap-2">
                  {rec ? (
                    <Badge tone={rec.status === "PRESENT" ? "green" : rec.status === "ABSENT" ? "red" : "gold"}>
                      {rec.status}{rec.method === "FOREMAN_MARKED" ? " • foreman" : ""}
                    </Badge>
                  ) : (
                    <Badge tone="muted">not marked</Badge>
                  )}
                  {canMark && (
                    <span className="flex gap-1">
                      {(["PRESENT", "LATE", "HALF_DAY", "ABSENT"] as const).map((s) => (
                        <ActionButtonForm
                          key={s}
                          action={foremanMarkAttendanceAction}
                          hidden={{ projectId, crewMemberId: m.id, status: s, date: day }}
                          label={s === "PRESENT" ? "P" : s === "LATE" ? "L" : s === "HALF_DAY" ? "½" : "A"}
                          className="rounded-lg border border-line px-2 py-0.5 text-xs hover:border-gold"
                        />
                      ))}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
          {members.length === 0 && <li className="text-sm text-muted">No active crew members — add members in the Crew tab first.</li>}
        </ul>
      </Card>

      {canEdit && (records ?? []).length > 0 && (
        <Card>
          <h2 className="font-display text-base font-semibold">Edit a record (reason required)</h2>
          <ul className="mt-3 space-y-2">
            {(records ?? []).map((r) => (
              <li key={r.id} className="rounded-xl border border-line p-3">
                <p className="text-sm">
                  {r.crewMember.user.name} — currently <Badge tone="muted">{r.status}</Badge>
                </p>
                <ActionForm action={editAttendanceAction} className="mt-2 flex flex-wrap items-end gap-2" successText="Updated and audit-logged.">
                  <input type="hidden" name="recordId" value={r.id} />
                  <select name="status" className="rounded-xl border border-line bg-transparent px-2 py-1.5 text-xs" defaultValue={r.status} aria-label="New status">
                    {["PRESENT", "LATE", "HALF_DAY", "ABSENT"].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <Input name="reason" required minLength={3} maxLength={200} placeholder="Reason (required)" className="w-52 py-1.5 text-xs" />
                  <Button type="submit" size="sm" variant="outline">Save</Button>
                </ActionForm>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

async function TasksTab({
  projectId,
  members,
  canManage,
  canLog,
}: {
  projectId: string;
  members: Array<{ id: string; user: { name: string } }>;
  canManage: boolean;
  canLog: boolean;
}) {
  const tasks = await safeDb(() =>
    prisma.task.findMany({ where: { projectId }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, unit: true, targetQty: true, progressPct: true, status: true, flagged: true } }),
  );

  return (
    <div className="space-y-5">
      <Card>
        <h2 className="font-display text-base font-semibold">Tasks</h2>
        <ul className="mt-3 space-y-3">
          {(tasks ?? []).map((t) => (
            <li key={t.id} className="rounded-xl border border-line p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">
                  {t.title} {t.flagged && <Badge tone="red">flagged</Badge>}
                </span>
                <Badge tone={t.status === "DONE" ? "green" : t.status === "BLOCKED" ? "red" : "gold"}>{t.status}</Badge>
              </div>
              <p className="mt-1 text-xs text-muted">
                {t.targetQty != null ? `Target ${t.targetQty} ${t.unit ?? ""} • ` : ""}progress {t.progressPct}%
              </p>
              <div className="mt-2 h-1.5 w-full rounded-full bg-line">
                <div className="h-1.5 rounded-full bg-gold" style={{ width: `${t.progressPct}%` }} />
              </div>
              {canManage && (
                <ActionForm action={updateTaskAction} className="mt-2 flex flex-wrap items-end gap-2" successText="Task updated.">
                  <input type="hidden" name="taskId" value={t.id} />
                  <select name="status" defaultValue={t.status} className="rounded-xl border border-line bg-transparent px-2 py-1.5 text-xs" aria-label="Status">
                    {["OPEN", "IN_PROGRESS", "DONE", "BLOCKED"].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <Input name="progressPct" type="number" min="0" max="100" defaultValue={t.progressPct} className="w-24 py-1.5 text-xs" aria-label="Progress %" />
                  <label className="flex items-center gap-1 text-xs text-muted">
                    <input type="checkbox" name="flagged" defaultChecked={t.flagged} className="size-3.5 accent-[var(--gold)]" /> flag
                  </label>
                  <Button type="submit" size="sm" variant="outline">Save</Button>
                </ActionForm>
              )}
            </li>
          ))}
          {(tasks ?? []).length === 0 && <li className="text-sm text-muted">No tasks yet.</li>}
        </ul>
        {canManage && (
          <ActionForm action={createTaskAction} className="mt-4 space-y-3" successText="Task created." resetOnSuccess>
            <input type="hidden" name="projectId" value={projectId} />
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <Label htmlFor="tk-title">Task</Label>
                <Input id="tk-title" name="title" required minLength={2} maxLength={160} placeholder="e.g. Plaster west wall" />
              </div>
              <div>
                <Label htmlFor="tk-unit">Unit</Label>
                <Input id="tk-unit" name="unit" maxLength={20} placeholder="m²" />
              </div>
              <div>
                <Label htmlFor="tk-qty">Target quantity</Label>
                <Input id="tk-qty" name="targetQty" type="number" min="0" step="0.1" />
              </div>
            </div>
            <Button type="submit" size="sm">Create task</Button>
          </ActionForm>
        )}
      </Card>

      {canLog && (
        <Card>
          <h2 className="font-display text-base font-semibold">Work log</h2>
          <p className="mt-1 text-xs text-muted">Hours and quantities recorded here feed payroll calculations.</p>
          {members.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Add crew members first.</p>
          ) : (
            <ActionForm action={createWorkLogAction} className="mt-3 space-y-3" successText="Work logged." resetOnSuccess>
              <input type="hidden" name="projectId" value={projectId} />
              <div className="grid gap-3 md:grid-cols-4">
                <div>
                  <Label htmlFor="wl-member">Crew member</Label>
                  <select id="wl-member" name="crewMemberId" required className="w-full rounded-xl border border-line bg-transparent px-3 py-2 text-sm">
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>{m.user.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label htmlFor="wl-hours">Hours</Label>
                  <Input id="wl-hours" name="hours" type="number" min="0" max="24" step="0.25" />
                </div>
                <div>
                  <Label htmlFor="wl-qty">Quantity</Label>
                  <Input id="wl-qty" name="quantity" type="number" min="0" step="0.1" />
                </div>
                <div>
                  <Label htmlFor="wl-note">Note</Label>
                  <Input id="wl-note" name="note" maxLength={500} />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-muted">
                <input type="checkbox" name="issueFlag" className="size-3.5 accent-[var(--gold)]" /> flag an issue on this entry
              </label>
              <Button type="submit" size="sm">Log work</Button>
            </ActionForm>
          )}
        </Card>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

async function PayrollTab({
  projectId,
  ownerId,
  members,
  canManage,
  canApprove,
  periodId,
}: {
  projectId: string;
  ownerId: string;
  members: Array<{ id: string; user: { name: string } }>;
  canManage: boolean;
  canApprove: boolean;
  periodId?: string;
}) {
  const periods = await safeDb(() =>
    prisma.payrollPeriod.findMany({ where: { projectId }, orderBy: { createdAt: "desc" }, select: { id: true, name: true, start: true, end: true, status: true } }),
  );
  const selected = periodId ? (periods ?? []).find((p) => p.id === periodId) : (periods ?? [])[0];
  const hasRate = await safeDb(() => prisma.wageRate.count({ where: { ownerId, active: true } }));
  const entries = selected
    ? await safeDb(() =>
        prisma.payrollEntry.findMany({
          where: { periodId: selected.id },
          include: { crewMember: { include: { user: { select: { name: true } } } } },
        }),
      )
    : [];
  const totals = (entries ?? []).reduce(
    (acc, e) => ({ gross: acc.gross + e.grossEtb, net: acc.net + e.netEtb }),
    { gross: 0, net: 0 },
  );

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-gold/40 bg-gold-soft px-4 py-3 text-sm font-medium">
        Tatari records payments, it does not move money. Entries become “paid (recorded)” only when BOTH sides confirm.
      </div>

      <Card>
        <h2 className="font-display text-base font-semibold">Payroll periods</h2>
        <ul className="mt-3 space-y-2">
          {(periods ?? []).map((p) => (
            <li key={p.id} className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-sm">
              <Link href={`/app/business/work/${projectId}?tab=payroll&period=${p.id}`} className="hover:text-gold">
                {p.name} <span className="text-xs text-muted">{formatDate(p.start)} → {formatDate(p.end)}</span>
              </Link>
              <Badge tone={p.status === "APPROVED" ? "green" : "gold"}>{p.status}</Badge>
            </li>
          ))}
          {(periods ?? []).length === 0 && <li className="text-sm text-muted">No periods yet.</li>}
        </ul>
        {canManage && (
          <ActionForm action={createPayrollPeriodAction} className="mt-4 flex flex-wrap items-end gap-3" successText="Period created." resetOnSuccess>
            <input type="hidden" name="projectId" value={projectId} />
            <div>
              <Label htmlFor="pp-name">Period name</Label>
              <Input id="pp-name" name="name" required maxLength={60} placeholder="e.g. Week 50" />
            </div>
            <div>
              <Label htmlFor="pp-start">Start</Label>
              <Input id="pp-start" name="start" type="date" required />
            </div>
            <div>
              <Label htmlFor="pp-end">End</Label>
              <Input id="pp-end" name="end" type="date" required />
            </div>
            <Button type="submit" size="sm">Create period</Button>
          </ActionForm>
        )}
      </Card>

      {selected && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold">{selected.name} — entries</h2>
            {canManage && selected.status === "DRAFT" && (
              <ActionForm action={computePayrollPeriodAction} successText="Calculated from attendance and work logs.">
                <input type="hidden" name="periodId" value={selected.id} />
                <Button type="submit" size="sm">Calculate from records</Button>
              </ActionForm>
            )}
          </div>
          {!(hasRate ?? 0) && <p className="mt-2 text-sm text-muted">Set a wage rate first — Tatari never invents pay amounts.</p>}
          {(entries ?? []).length === 0 ? (
            <p className="mt-3 text-sm text-muted">No entries yet — calculate from records once attendance and work logs exist.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {(entries ?? []).map((e) => (
                <li key={e.id} className="rounded-xl border border-line p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium">{e.crewMember.user.name}</span>
                    <Badge tone={e.status === "PAID_RECORDED" ? "green" : e.status === "APPROVED" ? "gold" : "muted"}>
                      {e.status === "PAID_RECORDED" ? "paid (recorded)" : e.status.toLowerCase()}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {e.wageType.toLowerCase()} • {e.wageType === "HOURLY" ? `${e.baseHours}h` : e.wageType === "PIECE" ? `${e.piecesDone} pcs` : `${e.daysWorked}d`}
                  </p>
                  <p className="mt-1 text-sm">
                    Gross <span className="font-medium">{formatMoney(e.grossEtb)}</span> → Net{" "}
                    <span className="font-semibold text-gold">{formatMoney(e.netEtb)}</span>
                  </p>
                  {e.disputeStatus === "DISPUTED" && (
                    <p className="mt-1 text-xs text-red">Worker disputes this entry: {e.disputeNote}</p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-2">
                    {canApprove && e.status !== "PAID_RECORDED" && (
                      <ActionButtonForm
                        action={approvePayrollEntryAction}
                        hidden={{ entryId: e.id }}
                        label={e.status === "DRAFT" ? "Approve" : "Confirm paid (recorded)"}
                        className="rounded-full bg-gold px-3 py-1 text-xs font-semibold text-[#171105]"
                        confirmText={e.status === "APPROVED" ? "Record that you paid this amount outside Tatari? The worker must still confirm receipt." : undefined}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {(entries ?? []).length > 0 && (
            <p className="mt-3 text-xs text-muted">
              Period totals (calculated, not paid): gross {formatMoney(totals.gross)} • net {formatMoney(totals.net)}
            </p>
          )}
        </Card>
      )}

      {canManage && members.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <h2 className="font-display text-base font-semibold">Record advance</h2>
            <ActionForm action={createAdvanceAction} className="mt-3 space-y-3" successText="Advance recorded." resetOnSuccess>
              <input type="hidden" name="projectId" value={projectId} />
              <select name="crewMemberId" required className="w-full rounded-xl border border-line bg-transparent px-3 py-2 text-sm" aria-label="Crew member">
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.user.name}</option>
                ))}
              </select>
              <Input name="amountEtb" type="number" min="1" step="0.01" required placeholder="Amount (ETB)" />
              <Input name="note" maxLength={300} placeholder="Note (optional)" />
              <Button type="submit" size="sm" variant="outline">Record</Button>
            </ActionForm>
          </Card>
          <Card>
            <h2 className="font-display text-base font-semibold">Record deduction</h2>
            <ActionForm action={createDeductionAction} className="mt-3 space-y-3" successText="Deduction recorded." resetOnSuccess>
              <input type="hidden" name="projectId" value={projectId} />
              <select name="crewMemberId" required className="w-full rounded-xl border border-line bg-transparent px-3 py-2 text-sm" aria-label="Crew member">
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.user.name}</option>
                ))}
              </select>
              <Input name="amountEtb" type="number" min="1" step="0.01" required placeholder="Amount (ETB)" />
              <Input name="reason" required minLength={3} maxLength={200} placeholder="Reason (required)" />
              <Button type="submit" size="sm" variant="outline">Record</Button>
            </ActionForm>
          </Card>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

async function IssuesTab({ projectId, canManage, isCrewWorker }: { projectId: string; canManage: boolean; isCrewWorker: boolean }) {
  const issues = await safeDb(() =>
    prisma.siteIssue.findMany({ where: { projectId }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, severity: true, status: true, resolutionNote: true, createdAt: true } }),
  );

  return (
    <div className="space-y-5">
      <Card>
        <h2 className="font-display text-base font-semibold">Site issues</h2>
        <ul className="mt-3 space-y-2">
          {(issues ?? []).map((i) => (
            <li key={i.id} className="rounded-xl border border-line p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm">{i.title}</span>
                <span className="flex gap-1">
                  <Badge tone={i.severity === "HIGH" ? "red" : i.severity === "LOW" ? "muted" : "gold"}>{i.severity}</Badge>
                  <Badge tone={i.status === "RESOLVED" ? "green" : "gold"}>{i.status}</Badge>
                </span>
              </div>
              <p className="mt-1 text-[11px] text-muted">{formatDate(i.createdAt)}</p>
              {i.resolutionNote && <p className="mt-1 text-xs text-muted">Fix: {i.resolutionNote}</p>}
              {canManage && i.status === "OPEN" && (
                <ActionForm action={resolveIssueAction} className="mt-2 flex flex-wrap items-end gap-2" successText="Issue closed.">
                  <input type="hidden" name="issueId" value={i.id} />
                  <Input name="resolutionNote" maxLength={500} placeholder="How was it fixed?" className="w-64 py-1.5 text-xs" />
                  <Button type="submit" size="sm" variant="outline">Resolve</Button>
                </ActionForm>
              )}
            </li>
          ))}
          {(issues ?? []).length === 0 && <li className="text-sm text-muted">No issues reported — honest empty state.</li>}
        </ul>
      </Card>

      <Card>
        <h2 className="font-display text-base font-semibold">Report an issue</h2>
        <ActionForm action={createIssueAction} className="mt-3 space-y-3" successText="Issue reported — the project owner is notified." resetOnSuccess>
          <input type="hidden" name="projectId" value={projectId} />
          <Input name="title" required minLength={3} maxLength={160} placeholder="What happened?" />
          <div>
            <Label htmlFor="iss-sev">Severity</Label>
            <select id="iss-sev" name="severity" className="w-full rounded-xl border border-line bg-transparent px-3 py-2 text-sm" defaultValue="MEDIUM">
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </div>
          <Textarea name="note" rows={2} maxLength={500} placeholder="Details (optional)" />
          <Button type="submit" size="sm">Report</Button>
        </ActionForm>
        <p className="mt-2 text-[11px] text-muted">
          Emergencies are different: call 907 (police) or 939 (ambulance) in Addis Ababa. Tatari is not an emergency service.
        </p>
      </Card>
    </div>
  );
}
