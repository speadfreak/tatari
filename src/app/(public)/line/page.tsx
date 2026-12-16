import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquareText, Phone, Smartphone, Wallet } from "lucide-react";
import { getLocale } from "@/lib/i18n/server";
import { getDictionary } from "@/lib/i18n/dict-server";
import { getSessionUser } from "@/lib/auth";
import { Card } from "@/components/ui/primitives";
import { lineAdapters } from "@/lib/line/channels";
import { LineLinkPanel } from "@/components/app/line-link-panel";

export const metadata: Metadata = {
  title: "Tatari Line — ታታሪ መስመር",
  description:
    "No smartphone needed. Register, get job alerts, claim work, check in and get help over Telegram, SMS and USSD — Amharic first. Free for workers.",
  alternates: { canonical: "/line" },
};

export const dynamic = "force-dynamic";

export default async function LinePage() {
  const d = getDictionary(await getLocale());
  const user = await getSessionUser();

  const channels = [
    {
      name: "Telegram",
      icon: Smartphone,
      status: lineAdapters.TELEGRAM.statusLine(),
      connected: lineAdapters.TELEGRAM.connected(),
      how: d.line.telegramHow as string,
    },
    {
      name: "SMS",
      icon: MessageSquareText,
      status: lineAdapters.SMS.statusLine(),
      connected: lineAdapters.SMS.connected(),
      how: d.line.smsHow as string,
    },
    {
      name: "USSD",
      icon: Phone,
      status: lineAdapters.USSD.statusLine(),
      connected: lineAdapters.USSD.connected(),
      how: d.line.ussdHow as string,
    },
  ];

  return (
    <div className="px-4 pb-24 pt-32 sm:px-6">
      <section className="mx-auto max-w-4xl text-center">
        <h1 className="font-display text-balance text-4xl font-bold sm:text-6xl">
          Tatari Line <span className="text-gold">· ታታሪ መስመር</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-lg text-muted">{d.line.subtitle}</p>
      </section>

      <section className="mx-auto mt-12 grid max-w-6xl gap-4 sm:grid-cols-3">
        {channels.map((c) => (
          <Card key={c.name}>
            <span className="grid size-11 place-items-center rounded-xl bg-gold-soft text-gold">
              <c.icon className="size-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 flex items-center gap-2 font-display text-lg font-semibold">
              {c.name}
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${
                  c.connected ? "bg-green-soft text-green" : "bg-black/5 text-muted"
                }`}
              >
                {c.connected ? d.line.connected : d.line.notConnected}
              </span>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{c.how}</p>
            <p className="mt-2 border-t border-black/5 pt-2 text-xs leading-relaxed text-muted/80">{c.status}</p>
          </Card>
        ))}
      </section>

      <section className="mx-auto mt-10 max-w-3xl">
        <Card>
          <h2 className="font-display text-lg font-semibold">{d.line.menuTitle}</h2>
          <div className="mt-3 grid gap-1 font-mono text-sm">
            {[
              "1 — ስራ ፈልግ / Find work",
              "2 — አሁን ዝግጁ ነኝ / I'm available now",
              "3 — ስራዎቼ / My jobs",
              "4 — መገኘት መዝግብ / Check in",
              "5 — እርዳታ / Help",
            ].map((row) => (
              <div key={row} className="rounded-lg bg-black/[0.03] px-3 py-1.5">
                {row}
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">{d.line.menuNote}</p>
        </Card>
      </section>

      {user ? (
        <section className="mx-auto mt-6 max-w-3xl">
          <LineLinkPanel />
        </section>
      ) : (
        <section className="mx-auto mt-6 max-w-3xl text-center">
          <Card>
            <p className="text-sm text-muted">{d.line.loginToLink}</p>
            <Link href="/login" className="mt-3 inline-block rounded-xl bg-gold px-5 py-2 text-sm font-semibold text-black">
              {d.common.login}
            </Link>
          </Card>
        </section>
      )}

      <section className="mx-auto mt-8 max-w-3xl">
        <Card className="border-red/30 bg-red-soft/40">
          <div className="flex items-start gap-3">
            <Wallet className="mt-0.5 size-5 shrink-0 text-red" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-foreground/90">{d.line.safetyNote}</p>
          </div>
        </Card>
      </section>
    </div>
  );
}
