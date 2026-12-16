import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { requireDashboardUser } from "../../guard";
import { Badge, Card, EmptyState, Input, Label, Button } from "@/components/ui/primitives";
import { ActionForm, ActionButtonForm } from "@/components/app/wm/action-form";
import { CheckInForm } from "@/components/app/wm/check-in-form";
import { workerConfirmEntryAction, workerDisputeEntryAction, selfCheckOutAction } from "@/actions/work-manager";
import { formatDate, formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My work records — Tatari",
  description: "Your crews, attendance and pay statements. Confirming records is always free for workers.",
};

export default async function WorkerWorkPage() {
  const user = await requireDashboardUser(["WORKER", "AGENT"]);
  if (!isDbConfigured()) {
    return <Card><p className="text-sm text-muted">Database not configured — records unavailable. Nothing is faked.</p></Card>;
  }

  const memberships = await safeDb(() =>
    prisma.crewMember.findMany({
      where: { userId: user.id, active: true },
      include: { crew: { include: { project: { select: { id: true, name: true, subCity: true } } } } },
    }),
  );
  const memberIds = (memberships ?? []).map((m) => m.id);
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
  const todayShifts = memberIds.length
    ? await safeDb(() =>
        prisma.shift.findMany({
          where: { crew: { members: { some: { id: { in: memberIds } } } }, date: today },
          select: { id: true, crewId: true, plannedStart: true },
        }),
      )
    : [];
  const todayAttendance = memberIds.length
    ? await safeDb(() =>
        prisma.attendanceRecord.findMany({
          where: { crewMemberId: { in: memberIds }, shift: { date: today } },
          select: { crewMemberId: true, checkInAt: true, checkOutAt: true, status: true },
        }),
      )
    : [];
  const history = memberIds.length
    ? await safeDb(() =>
        prisma.attendanceRecord.findMany({
          where: { crewMemberId: { in: memberIds } },
          orderBy: { createdAt: "desc" },
          take: 10,
          include: { crewMember: { select: { user: { select: { name: true } } } }, shift: { select: { date: true } } },
        }),
      )
    : [];
  const statements = memberIds.length
    ? await safeDb(() =>
        prisma.payrollEntry.findMany({
          where: { crewMemberId: { in: memberIds } },
          orderBy: { createdAt: "desc" },
          take: 20,
          include: { period: { select: { name: true, project: { select: { name: true } } } } },
        }),
      )
    : [];

  const checkedInToday = new Set((todayAttendance ?? []).filter((a) => a.checkInAt).map((a) => a.crewMemberId));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold">My work</h1>
        <p className="mt-1 text-sm text-muted">Your real records only. Confirming or disputing an entry is always free.</p>
      </div>

      <section>
        <h2 className="mb-3 font-display text-base font-semibold">Today — check in</h2>
        {(memberships ?? []).length === 0 ? (
          <EmptyState title="No crew memberships" body="When an employer adds you to a project crew, your attendance and pay records appear here." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {(memberships ?? []).map((m) => {
              const shift = (todayShifts ?? []).find((s) => s.crewId === m.crewId);
              const checkedIn = checkedInToday.has(m.id);
              const rec = (todayAttendance ?? []).find((a) => a.crewMemberId === m.id);
              return (
                <Card key={m.id}>
                  <p className="font-medium">{m.crew.project.name}</p>
                  <p className="mt-0.5 text-xs text-muted">{m.crew.name} • {m.crew.project.subCity ?? "Addis Ababa"} {m.trade ? `• ${m.trade}` : ""}</p>
                  {!shift ? (
                    <p className="mt-3 text-xs text-muted">No shift scheduled today — your foreman starts shifts.</p>
                  ) : checkedIn ? (
                    <div className="mt-3 space-y-2">
                      <Badge tone="green">Checked in{rec?.checkOutAt ? " • checked out" : ""}</Badge>
                      {!rec?.checkOutAt && (
                        <ActionButtonForm action={selfCheckOutAction} hidden={{ projectId: m.crew.project.id, crewMemberId: m.id }} label="Check out" className="block w-full rounded-full border border-line px-5 py-2 text-sm hover:border-gold" />
                      )}
                    </div>
                  ) : (
                    <div className="mt-3">
                      <CheckInForm projectId={m.crew.project.id} crewMemberId={m.id} />
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-display text-base font-semibold">My attendance (last 10)</h2>
          {(history ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-muted">No attendance records yet — honest empty state, nothing faked.</p>
          ) : (
            <ul className="mt-3 space-y-1.5 text-sm">
              {(history ?? []).map((h) => (
                <li key={h.id} className="flex items-center justify-between">
                  <span>{formatDate(h.shift.date)}</span>
                  <span className="flex items-center gap-2">
                    {h.checkInAt && <span className="text-xs text-muted">{new Date(h.checkInAt).toISOString().slice(11, 16)} UTC</span>}
                    <Badge tone={h.status === "PRESENT" ? "green" : h.status === "ABSENT" ? "red" : "gold"}>{h.status}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="font-display text-base font-semibold">My pay statements</h2>
          <p className="mt-1 text-xs text-muted">
            “Paid (recorded)” appears only after you confirm receipt. Disagree? Open a dispute with a note — the employer sees it.
          </p>
          {(statements ?? []).length === 0 ? (
            <p className="mt-2 text-sm text-muted">No statements yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {(statements ?? []).map((e) => (
                <li key={e.id} className="rounded-xl border border-line p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{e.period.name}</span>
                    <Badge tone={e.status === "PAID_RECORDED" ? "green" : e.status === "APPROVED" ? "gold" : "muted"}>
                      {e.status === "PAID_RECORDED" ? "paid (recorded)" : e.status.toLowerCase()}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">{e.period.project.name} • net {formatMoney(e.netEtb)}</p>
                  {e.disputeStatus === "DISPUTED" && <p className="mt-1 text-xs text-red">Dispute opened — under review.</p>}
                  {e.status === "APPROVED" && e.disputeStatus !== "DISPUTED" && (
                    <div className="mt-2 space-y-2">
                      <ActionButtonForm
                        action={workerConfirmEntryAction}
                        hidden={{ entryId: e.id }}
                        label="I received this"
                        className="rounded-full bg-gold px-4 py-1.5 text-xs font-semibold text-[#171105]"
                      />
                      <ActionForm action={workerDisputeEntryAction} className="flex items-end gap-2" successText="Dispute opened.">
                        <input type="hidden" name="entryId" value={e.id} />
                        <Input name="disputeNote" required minLength={5} maxLength={500} placeholder="What's wrong?" className="py-1.5 text-xs" />
                        <Button type="submit" size="sm" variant="outline">Dispute</Button>
                      </ActionForm>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
