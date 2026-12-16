/**
 * Tatari Line — USSD endpoint. Stateless menu renderer for an aggregator
 * to POST into. No Ethiopian telecom aggregator is contracted yet — the
 * endpoint is live and honest about that. Aggregators typically send
 * {msisdn/session, input} and expect the menu text back (response shape
 * to be finalized with the aggregator's contract).
 */
import { NextRequest, NextResponse } from "next/server";
import { handleInboundMessage, redactAddress } from "@/lib/line/runtime";

export const dynamic = "force-dynamic";

type UssdPayload = {
  msisdn?: string;
  sessionId?: string;
  input?: string;
  newSession?: boolean;
};

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: UssdPayload;
  try {
    body = (await req.json()) as UssdPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "BAD_JSON" }, { status: 400 });
  }
  if (!body.msisdn) {
    return NextResponse.json({ ok: false, error: "MSISDN_REQUIRED" }, { status: 400 });
  }
  const result = await handleInboundMessage(
    { channel: "USSD", address: body.msisdn, displayId: redactAddress(body.msisdn) },
    body.newSession ? "" : (body.input ?? ""),
  );
  // Standard USSD continuation response; the exact envelope is finalized
  // with the aggregator during integration.
  return NextResponse.json({ ok: true, message: result.reply ?? "" });
}

export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    channel: "USSD",
    configured: false,
    status: "NOT_CONNECTED",
    message: "Stateless menu engine ready — awaiting an Ethiopian telecom aggregator contract.",
  });
}
