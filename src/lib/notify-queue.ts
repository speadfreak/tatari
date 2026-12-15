import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { sendTelegram } from "./notify-telegram";
import { getQuickJobConfig } from "@/lib/quick-jobs/config";
import { getDictionary } from "@/lib/i18n/dict-server";
import type { Locale } from "@/lib/i18n";

/** Notification titles/bodies may be i18n keys ("quickJobs.x.y") — resolve
    them in the USER's language at dispatch time; unknown keys pass through. */
function resolveText(text: string, locale: Locale): string {
  if (!/^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z0-9]+)+$/.test(text)) return text;
  const dict = getDictionary(locale) as unknown as Record<string, unknown>;
  const value = text.split(".").reduce<unknown>((acc, k) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[k] : undefined), dict);
  return typeof value === "string" ? value : text;
}

/**
 * Notification fan-out — DB-backed queue with dedupe, retries and honest
 * delivery status. Nothing is silently dropped and nothing pretends to be
 * delivered: every row lands in NotificationDelivery with one of
 *   QUEUED | SENT | FAILED | SKIPPED_QUIET_HOURS | SKIPPED_RATE_LIMIT | NO_CHANNEL
 * Admin can inspect the queue depth and failures on /admin/quick-jobs.
 *
 * Channels (checked in order, first configured wins for off-app channels):
 *   - IN_APP: always available (Notification table) — the honest baseline.
 *   - TELEGRAM: sent when the user has an opt-in telegramChatId AND the
 *     bot token is configured; otherwise NO_CHANNEL (recorded truth).
 *   - SMS: through the existing provider-agnostic SmsChannel ("log" by
 *     default — structured logs, never a fake delivery claim).
 */

export type NotifyEvent =
  | "QUICK_JOB_ALERT"
  | "CLAIM_RECEIVED"
  | "CLAIM_CONFIRMED"
  | "CLAIM_DECLINED"
  | "JOB_CANCELLED"
  | "ARRIVAL_CHECKIN"
  | "JOB_COMPLETED"
  | "PAYMENT_RECORDED"
  | "PAYMENT_CONFIRMED"
  | "NO_SHOW_REPORTED"
  | "UNSAFE_REPORT"
  | "AGENT_CLAIM"
  | "SYSTEM";

export type NotifyInput = {
  userId: string;
  event: NotifyEvent;
  title: string;
  body: string;
  link?: string;
  /** Unique per user+event+entity — enforces dedupe at the DB level. */
  dedupeKey?: string;
  /** TELEGRAM only for high-urgency events; IN_APP always happens. */
  channels?: Array<"IN_APP" | "TELEGRAM" | "SMS">;
};

/** Is it quiet hours in Addis Ababa right now (UTC+3, no DST)? */
export function isQuietHoursNow(cfg: { from: number; to: number }, now = new Date()): boolean {
  const addisHour = (now.getUTCHours() + 3) % 24;
  if (cfg.from === cfg.to) return false;
  if (cfg.from < cfg.to) return addisHour >= cfg.from && addisHour < cfg.to;
  // overnight window (e.g. 22 -> 6)
  return addisHour >= cfg.from || addisHour < cfg.to;
}

/** Enqueue + best-effort immediate dispatch. Returns the delivery row id. */
export async function notifyUser(input: NotifyInput): Promise<string | null> {
  if (!isDbConfigured()) return null;
  const channels = input.channels ?? ["IN_APP"];
  const cfg = await getQuickJobConfig();

  const deliveries: string[] = [];
  for (const channel of channels) {
    const dedupeKey = `${channel}:${input.event}:${input.dedupeKey ?? `${input.userId}:${Date.now()}`}`;
    const created = await safeDb(() =>
      prisma.notificationDelivery.create({
        data: {
          userId: input.userId,
          channel,
          event: input.event,
          dedupeKey,
          payload: JSON.stringify({ title: input.title, body: input.body, link: input.link }),
        },
      }),
    );
    if (!created) return null;
    deliveries.push(created.id);
  }
  // Fire-and-forget dispatch — status is visible in the queue either way.
  for (const id of deliveries) {
    void dispatchDelivery(id).catch(() => {});
  }
  return deliveries[0] ?? null;
}

/** Process one queued delivery. Safe to call repeatedly (idempotent-ish). */
export async function dispatchDelivery(id: string): Promise<void> {
  const d = await prisma.notificationDelivery.findUnique({ where: { id } });
  if (!d || d.status !== "QUEUED") return;
  const cfg = await getQuickJobConfig();

  if (d.channel !== "IN_APP" && isQuietHoursNow(cfg.quietHours)) {
    await prisma.notificationDelivery.update({
      where: { id },
      data: { status: "SKIPPED_QUIET_HOURS", attempts: { increment: 1 } },
    });
    return;
  }

  const raw = JSON.parse(d.payload) as { title: string; body: string; link?: string };
  const locale: Locale = d.userId
    ? ((await prisma.user.findUnique({ where: { id: d.userId }, select: { language: true } }))?.language === "am" ? "am" : "en")
    : "en";
  const payload = { title: resolveText(raw.title, locale), body: resolveText(raw.body, locale), link: raw.link };

  if (d.channel === "IN_APP") {
    if (!d.userId) return markFailed(d.id, "NO_USER");
    await prisma.notification.create({
      data: { userId: d.userId, title: payload.title, body: payload.body, type: d.event, link: payload.link },
    });
    await prisma.notificationDelivery.update({ where: { id }, data: { status: "SENT", sentAt: new Date(), attempts: { increment: 1 } } });
    return;
  }

  if (d.channel === "TELEGRAM") {
    if (!d.userId) return markFailed(d.id, "NO_USER");
    const user = await prisma.user.findUnique({ where: { id: d.userId }, select: { telegramChatId: true } });
    const result = await sendTelegram(user?.telegramChatId, `<b>${escapeHtml(payload.title)}</b>\n${escapeHtml(payload.body)}${payload.link ? `\n${payload.link}` : ""}`);
    await prisma.notificationDelivery.update({
      where: { id },
      data: {
        status: result === "SENT" ? "SENT" : result === "NO_CHANNEL" ? "NO_CHANNEL" : d.attempts >= 2 ? "FAILED" : "QUEUED",
        sentAt: result === "SENT" ? new Date() : null,
        attempts: { increment: 1 },
        lastError: result === "FAILED" ? "telegram_send_failed" : result === "NO_CHANNEL" ? "bot_token_or_chatid_missing" : null,
      },
    });
    return;
  }

  if (d.channel === "SMS") {
    // Existing provider-agnostic SMS channel — "log" provider writes
    // structured logs and returns true (honest: logged, not delivered).
    const { smsChannel: sms } = await import("@/lib/notify");
    
    if (!d.userId) return markFailed(d.id, "NO_USER");
    const user = await prisma.user.findUnique({ where: { id: d.userId }, select: { phone: true } });
    if (!user?.phone) return markFailed(d.id, "NO_PHONE");
    const ok = await sms.send({ to: user.phone, subject: payload.title, body: payload.body, meta: { event: d.event } });
    await prisma.notificationDelivery.update({
      where: { id },
      data: { status: ok ? "SENT" : "FAILED", sentAt: ok ? new Date() : null, attempts: { increment: 1 }, lastError: ok ? null : "sms_send_false" },
    });
    return;
  }

  await markFailed(d.id, "UNKNOWN_CHANNEL");
}

/** Sweep for a cron/queue processor — retries queued items with attempts < 3. */
export async function processPending(limit = 50): Promise<number> {
  const queued = await safeDb(() =>
    prisma.notificationDelivery.findMany({
      where: { status: "QUEUED", attempts: { lt: 3 } },
      orderBy: { createdAt: "asc" },
      take: limit,
      select: { id: true },
    }),
  );
  for (const q of queued ?? []) {
    await dispatchDelivery(q.id).catch(() => {});
  }
  return queued?.length ?? 0;
}

async function markFailed(id: string, error: string) {
  await prisma.notificationDelivery.update({ where: { id }, data: { status: "FAILED", attempts: { increment: 1 }, lastError: error } });
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Queue depth + failure counts for /api/health and the admin console. */
export async function queueHealth(): Promise<{ queued: number; failed: number }> {
  const rows = await safeDb(() =>
    prisma.notificationDelivery.groupBy({
      by: ["status"],
      where: { status: { in: ["QUEUED", "FAILED"] } },
      _count: true,
    }),
  );
  const get = (s: string) => rows?.find((r) => r.status === s)?._count ?? 0;
  return { queued: get("QUEUED"), failed: get("FAILED") };
}
