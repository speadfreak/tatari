import { redirect } from "next/navigation";
import { prisma, safeDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getDictionary } from "@/lib/i18n/dict-server";
import { getLocale } from "@/lib/i18n/server";
import { Card } from "@/components/ui/primitives";
import QRCode from "qrcode";
import { AgentLineRegisterForm } from "@/components/app/agent-line-form";

export const dynamic = "force-dynamic";

export default async function AgentLinePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/app/agent/line");
  if (user.role !== "AGENT" && user.role !== "SUPER_ADMIN" && user.role !== "ADMIN") redirect("/app");
  const d = getDictionary(await getLocale());

  const workers = await safeDb(() =>
    prisma.lineIdentity.findMany({
      where: { channel: "SMS", verified: true, user: { isNot: null } },
      orderBy: { updatedAt: "desc" },
      take: 12,
      select: {
        id: true,
        address: true,
        updatedAt: true,
        user: { select: { id: true, name: true, workerProfile: { select: { subCity: true, skills: { take: 1, select: { skill: { select: { nameEn: true } } } } } } } },
      },
    }),
  );

  // Printable ID cards carry a QR that opens the worker's public passport or Line page.
  const cards = await Promise.all(
    (workers ?? []).map(async (w) => {
      const qr = await QRCode.toString(
        `${process.env.APP_URL ?? "https://tatari-gold.vercel.app"}/line`,
        { type: "svg", margin: 0, width: 96 },
      ).catch(() => "");
      return { ...w, qrSvg: qr };
    }),
  );

  return (
    <div className="px-4 pb-24 pt-24 sm:px-6">
      <header className="mx-auto max-w-5xl">
        <h1 className="font-display text-3xl font-bold">{d.line.agentTitle}</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{d.line.agentSubtitle}</p>
      </header>

      <section className="mx-auto mt-8 max-w-5xl">
        <Card className="p-5">
          <h2 className="font-display text-lg font-bold">{d.line.agentRegisterTitle}</h2>
          <p className="mt-1 text-xs text-muted">{d.line.agentRegisterNote}</p>
          <AgentLineRegisterForm />
        </Card>
      </section>

      <section className="mx-auto mt-10 max-w-5xl">
        <h2 className="font-display text-lg font-bold">{d.line.agentIdCards}</h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {(cards ?? []).length === 0 ? (
            <p className="text-sm text-muted">{d.line.agentNoWorkers}</p>
          ) : (
            (cards ?? []).map((c) => (
              <Card key={c.id} className="p-4" data-printable>
                <div className="flex items-center gap-3">
                  <div
                    className="size-24 shrink-0 [&>svg]:size-full"
                    dangerouslySetInnerHTML={{ __html: c.qrSvg }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="font-display font-bold">{c.user?.name ?? "—"}</p>
                    <p className="text-xs text-muted">{c.user?.workerProfile?.skills[0]?.skill.nameEn ?? "—"}</p>
                    <p className="text-xs text-muted">{c.user?.workerProfile?.subCity ?? "—"}</p>
                    <p className="mt-1 font-mono text-xs">{c.address}</p>
                  </div>
                </div>
                <p className="mt-2 border-t border-black/5 pt-2 text-[10px] text-muted">
                  {d.line.agentCardNote}
                </p>
              </Card>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
