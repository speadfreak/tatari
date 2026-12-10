import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/db";
import { flags } from "@/lib/flags";

export const dynamic = "force-dynamic";

/** GET /api/health — liveness + configuration truth (no secrets exposed). */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "tatari",
    time: new Date().toISOString(),
    database: isDbConfigured() ? "configured" : "not-configured",
    flags: { aiChat: flags.aiChat, payments: flags.payments, aiProvider: flags.aiProvider },
  });
}
