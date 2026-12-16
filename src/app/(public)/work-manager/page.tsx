import type { Metadata } from "next";
import Link from "next/link";
import { Button, Card } from "@/components/ui/primitives";
import { HonestNote } from "@/components/site/shared";
import { getDictionary } from "@/lib/i18n/dict-server";
import { getLocale } from "@/lib/i18n/server";
import { getSectionTaglines } from "@/lib/experience";
import { TaglineBand } from "@/components/site/tagline-band";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const taglines = await getSectionTaglines();
  return {
    title: "Work Manager — run every site, every day",
    description: `${taglines.workManager.en} ${taglines.workManager.am} — Projects, crews, attendance, tasks and payroll records for employers and crews. Tatari records payments, it does not move money.`,
    alternates: { canonical: "/work-manager" },
  };
}

const FEATURES = [
  {
    key: "projects",
    t: "Projects & sites",
    b: "One place per project: client, sub-city, status and your private budget notes.",
  },
  {
    key: "crew",
    t: "Crews from real hires",
    b: "Crew members come from confirmed Quick Jobs and hired workers — never invented names.",
  },
  {
    key: "attendance",
    t: "Attendance that fits Ethiopia",
    b: "Worker self check-in on a phone, foreman-marked for workers without one, approximate location only with consent.",
  },
  {
    key: "tasks",
    t: "Tasks & work logs",
    b: "Quantities, progress and issue flags — feeding honest daily reports.",
  },
  {
    key: "payroll",
    t: "Payroll records",
    b: "Calculations from attendance and your wage rates. Paid is a recorded status — both sides confirm it.",
  },
  {
    key: "worker",
    t: "Workers see their records",
    b: "Attendance history, pay statements, disputes — free for every worker, always.",
  },
];

export default async function WorkManagerPublicPage() {
  const d = getDictionary(await getLocale());
  const taglines = await getSectionTaglines();
  const user = await getSessionUser();
  const wm = d.wm;

  const isEmployer = user && user.role !== "WORKER" && user.role !== "AGENT";

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <h1 className="font-display text-4xl font-bold">{wm.publicTitle}</h1>
        <p className="mt-3 max-w-2xl text-muted">{wm.publicBody}</p>
        <TaglineBand tagline={taglines.workManager} />

        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={user ? (isEmployer ? "/app/business/work" : "/app/worker/work") : "/register?role=EMPLOYER_OWNER"}>
            <Button>{user ? (isEmployer ? wm.publicCta : wm.publicCtaWorker) : wm.publicCta}</Button>
          </Link>
          {user && !isEmployer && (
            <Link href="/app/business/work">
              <Button variant="outline">{wm.publicCta}</Button>
            </Link>
          )}
        </div>

        <div className="mt-5 rounded-xl border border-gold/40 bg-gold-soft px-4 py-3 text-sm font-medium">
          {wm.publicHonesty}
        </div>

        <section className="mt-10 grid gap-4 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <Card key={f.key}>
              <h2 className="font-display text-base font-semibold">{f.t}</h2>
              <p className="mt-1 text-sm text-muted">{f.b}</p>
            </Card>
          ))}
        </section>

        <section className="mt-10">
          <h2 className="font-display text-xl font-bold">Honest by design</h2>
          <ul className="mt-4 space-y-3 text-sm text-muted">
            <li>• Wage amounts come only from rates you set. Tatari never invents pay figures.</li>
            <li>• Overtime rules are configured by the employer — the calculation follows them.</li>
            <li>• Location is approximate (~1 km) and only with the worker&apos;s explicit consent.</li>
            <li>• Every attendance edit requires a reason and lands in the audit log.</li>
            <li>• Emergencies are never handled by chat: call 907 (police) or 939 (ambulance) in Addis Ababa.</li>
          </ul>
        </section>

        <HonestNote className="mt-8">
          Work Manager is a record and calculation tool. It does not move money, does not guarantee work, income, hiring or safety outcomes, and every figure shown comes from real records.
        </HonestNote>
      </div>
    </div>
  );
}
