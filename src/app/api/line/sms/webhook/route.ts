/**
 * Tatari Line — SMS webhook. HONEST: no provider is configured, so the
 * endpoint exists and reports its true state instead of pretending.
 * When an Ethiopian SMS provider is contracted (candidates documented in
 * docs/SYSTEMS.md — none integrated or tested), its inbound schema maps
 * to handleInboundMessage here.
 */
import { NextResponse } from "next/server";
import { lineAdapters } from "@/lib/line/channels";

export const dynamic = "force-dynamic";

export async function POST(): Promise<NextResponse> {
  return NextResponse.json(
    {
      ok: false,
      channel: "SMS",
      status: "NOT_CONNECTED",
      message:
        "No SMS provider is configured yet. This endpoint is ready for a provider contract; candidate providers are listed in docs/SYSTEMS.md. None are integrated or tested.",
    },
    { status: 501 },
  );
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    channel: "SMS",
    configured: lineAdapters.SMS.connected(),
    status: "NOT_CONNECTED",
  });
}
