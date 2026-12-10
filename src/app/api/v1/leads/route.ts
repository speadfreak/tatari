import { NextResponse, type NextRequest } from "next/server";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { leadSchema } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { emailChannel } from "@/lib/notify";

export const dynamic = "force-dynamic";

/**
 * POST /api/v1/leads — public lead capture (contact, partner, demo, support, report).
 * Validated with the same Zod schema used by server actions.
 */
export async function POST(req: NextRequest) {
  if (!rateLimit(`api-lead:${clientIp(req.headers)}`, 5, 30 * 60_000).ok) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many requests. Please try again later.", details: null } },
      { status: 429, headers: { "Retry-After": "1800" } },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_JSON", message: "Request body must be JSON.", details: null } },
      { status: 400 },
    );
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION", message: "Invalid lead payload.", details: parsed.error.flatten() } },
      { status: 422 },
    );
  }

  if (!isDbConfigured()) {
    return NextResponse.json(
      { error: { code: "DB_UNCONFIGURED", message: "Storage not connected yet. Try again soon.", details: null } },
      { status: 503 },
    );
  }

  const lead = await safeDb(() => prisma.leadInquiry.create({ data: parsed.data }));
  if (!lead) {
    return NextResponse.json(
      { error: { code: "DB_ERROR", message: "Could not save the lead.", details: null } },
      { status: 500 },
    );
  }

  await emailChannel.send({
    to: process.env.EMAIL_FROM ?? "admin@tatari.local",
    subject: `[Tatari ${parsed.data.type}] New lead from ${parsed.data.name}`,
    body: parsed.data.message,
    meta: { leadId: lead.id },
  });

  return NextResponse.json({ data: { id: lead.id, status: "NEW" } }, { status: 201 });
}
