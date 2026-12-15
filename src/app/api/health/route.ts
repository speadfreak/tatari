import { NextResponse } from "next/server";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { flags } from "@/lib/flags";
import { queueHealth } from "@/lib/notify-queue";
import { telegramConfigured } from "@/lib/notify-telegram";

export const dynamic = "force-dynamic";

/**
 * GET /api/health — liveness + REAL configuration and dependency truth.
 * No secrets exposed. Used by monitoring and the admin System health page.
 */
export async function GET() {
  const checks: Record<string, string> = {};

  // Real DB round-trip, not a config check.
  if (isDbConfigured()) {
    const ping = await safeDb(() => prisma.$queryRaw`SELECT 1`);
    checks.database = ping ? "ok" : "error";
  } else {
    checks.database = "not-configured";
  }

  // Notification queue depth — the honest backlog of fan-out work.
  const queue = isDbConfigured() && checks.database === "ok" ? await queueHealth() : { queued: -1, failed: -1 };
  checks.notificationQueue = `queued:${queue.queued} failed:${queue.failed}`;

  // Provider truth — "not-connected" is a valid, visible state.
  checks.smsProvider = process.env.SMS_PROVIDER ?? "log";
  checks.emailProvider = process.env.EMAIL_PROVIDER ?? "log";
  checks.telegram = telegramConfigured() ? "configured" : "not-connected";
  checks.aiProvider = flags.aiProvider ? "rule-based" : "disabled";
  checks.payments = flags.payments ? "connected" : "not-connected";

  const ok = checks.database === "ok" || checks.database === "not-configured";
  return NextResponse.json(
    { status: ok ? "ok" : "degraded", service: "tatari", time: new Date().toISOString(), checks, flags: { aiChat: flags.aiChat, payments: flags.payments } },
    { status: ok ? 200 : 503 },
  );
}
