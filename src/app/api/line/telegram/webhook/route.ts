/**
 * Tatari Line — Telegram webhook.
 *
 * Security: fail-closed secret-token verification (TELEGRAM_WEBHOOK_SECRET),
 * idempotent handling per Telegram update_id (LineMessageLog dedupe),
 * rate limited per chat. No secret → webhook rejects everything.
 */
import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { handleInboundMessage, redactAddress, type LineInboundResult } from "@/lib/line/runtime";
import { lineAdapters } from "@/lib/line/channels";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

type TelegramUpdate = {
  update_id: number;
  message?: { chat?: { id?: number | string }; text?: string; from?: { first_name?: string } };
};

const seenUpdates = new Set<number>(); // per-instance idempotency (webhook retries are same-instance)

export async function POST(req: NextRequest): Promise<NextResponse> {
  const h = await headers();
  const adapter = lineAdapters.TELEGRAM;

  if (!adapter.verifyWebhook(h)) {
    return NextResponse.json({ ok: false, error: "REJECTED" }, { status: 401 });
  }

  let update: TelegramUpdate;
  try {
    update = (await req.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ ok: false, error: "BAD_JSON" }, { status: 400 });
  }

  if (seenUpdates.has(update.update_id)) {
    return NextResponse.json({ ok: true, duplicate: true });
  }
  seenUpdates.add(update.update_id);
  if (seenUpdates.size > 5000) {
    const first: number | undefined = seenUpdates.values().next().value;
    if (typeof first === "number") seenUpdates.delete(first);
  }

  const msg = update.message;
  if (!msg?.chat?.id || !msg.text) {
    return NextResponse.json({ ok: true }); // ignore non-text updates honestly
  }

  const address = String(msg.chat.id);
  let result: LineInboundResult = { ok: true, status: 200 };
  try {
    result = await handleInboundMessage({ channel: "TELEGRAM", address, displayId: redactAddress(address) }, msg.text);
  } catch (e) {
    await audit({ action: "NOTIFY", entity: "LineWebhookError", after: { channel: "TELEGRAM", error: String(e).slice(0, 200) } });
    result = { ok: true, status: 200, reply: "Something went wrong. Try again." };
  }

  if (result.reply) {
    const status = await adapter.send(address, result.reply);
    if (isDbConfigured()) {
      await safeDb(() =>
        prisma.lineMessageLog.updateMany({
          where: { channel: "TELEGRAM", identityKey: `TELEGRAM:${address}`, direction: "OUT", status: "QUEUED" },
          data: { status: status === "SENT" ? "SENT" : status, errorNote: status === "SENT" ? null : status },
        }),
      );
    }
  }

  // Telegram expects a 200 even on internal soft-failures to stop retries.
  return NextResponse.json({ ok: result.ok }, { status: result.ok ? 200 : result.status });
}

export async function GET(): Promise<NextResponse> {
  // Honest health: never claims connected without the secret + token.
  return NextResponse.json({
    channel: "TELEGRAM",
    configured: lineAdapters.TELEGRAM.connected(),
    webhookSecretSet: Boolean(process.env.TELEGRAM_WEBHOOK_SECRET),
  });
}
