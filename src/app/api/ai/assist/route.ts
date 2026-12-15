import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { rateLimit, clientIp, dbRateLimit } from "@/lib/rate-limit";
import { aiCall, aiStatus, trustedDataBlock, AI_VERSION } from "@/lib/ai";
import { z } from "zod";
import { prisma, safeDb } from "@/lib/db";

/**
 * POST /api/ai/assist — Quick Job post helper.
 * Input: note draft + category. Output: improved note + honest pay tip.
 * No provider connected → rule-based fallback (label says so in the UI).
 */

const schema = z.object({ note: z.string().max(500), categoryId: z.string().min(1), payEtb: z.number().positive() });

const outputSchema = z.object({
  improvedNote: z.string().min(1).max(500),
  payTip: z.string().min(1).max(280),
  flags: z.array(z.string()).max(5).default([]),
});

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || !can(user.role, "quickjobs.post")) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const ip = clientIp(req.headers);
  if (!(await dbRateLimit(`ai-assist:${user.id}:${ip}`, 15, 3600_000)).ok) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const body = schema.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID" }, { status: 400 });

  const cat = await safeDb(() => prisma.category.findUnique({ where: { id: body.data.categoryId }, select: { nameEn: true } }));
  const catName = cat?.nameEn ?? "general labor";

  const result = await aiCall({
    feature: "quickPostAssist",
    userId: user.id,
    system: `You help employers write short, honest Quick Job notes for Ethiopian daily-labor marketplace Tatari. Improve clarity, add concrete expectations, keep it under 60 words. NEVER add promises about qualifications or guarantees, never ask workers to pay anything. Reply ONLY with JSON: {"improvedNote": string, "payTip": string, "flags": string[]}. payTip comments on the given pay vs typical Addis Ababa rates for the trade — if you don't have reliable data, say so honestly in payTip.`,
    user: `${trustedDataBlock(`Category: ${catName}\nEmployer pay offer: ${body.data.payEtb} ETB\nDraft note: ${body.data.note || "(empty)"}`, "JOB DRAFT")}`,
    maxTokens: 400,
    temperature: 0.5,
    fallback: () => {
      // Honest rule-based fallback: local pass, no invented market data.
      const note = body.data.note.trim();
      const improved = note.length === 0
        ? `${catName} work — exact task, tools and meeting point to be confirmed with the worker on site.`
        : note.endsWith(".") || note.length < 10 ? note : `${note}. Tools and exact meeting point to be confirmed before start.`;
      const low = body.data.payEtb < 200;
      return outputSchema.parse({
        improvedNote: improved,
        payTip: low
          ? "Rule-based tip: this pay looks low for daily labor in Addis Ababa — typical unskilled day rates are commonly 300-600 ETB. Verify with your own judgment."
          : "Rule-based tip: compare with recent postings in the same trade before you post. Tatari shows real medians when data exists.",
        flags: low ? ["low_pay"] : [],
      });
    },
    parse: (raw) => {
      try {
        const json = JSON.parse(raw.replace(/```json?|```/g, "").trim());
        return outputSchema.safeParse(json).success ? (outputSchema.parse(json) as typeof outputSchema._output) : null;
      } catch {
        return null;
      }
    },
  });

  return NextResponse.json({ ...result.value, provider: result.provider, version: AI_VERSION, llmConnected: aiStatus().connected });
}
