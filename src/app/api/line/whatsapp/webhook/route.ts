/**
 * Tatari Line — WhatsApp webhook. Placeholder behind a feature flag
 * (FEATURE_WHATSAPP_LINE, default OFF). It never pretends to work.
 */
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(): Promise<NextResponse> {
  const flagOn = process.env.FEATURE_WHATSAPP_LINE === "true";
  return NextResponse.json(
    {
      ok: false,
      channel: "WHATSAPP",
      status: flagOn ? "PENDING_PROVIDER" : "FLAG_OFF",
      message: "WhatsApp access is planned but not connected. No messages are processed.",
    },
    { status: flagOn ? 501 : 503 },
  );
}

export async function GET(): Promise<NextResponse> {
  const flagOn = process.env.FEATURE_WHATSAPP_LINE === "true";
  return NextResponse.json({
    channel: "WHATSAPP",
    configured: false,
    status: "NOT_CONNECTED",
    flag: flagOn ? "PENDING_PROVIDER" : "FLAG_OFF",
  });
}
