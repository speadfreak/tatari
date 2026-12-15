import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { rateLimit, clientIp, dbRateLimit } from "@/lib/rate-limit";
import { aiCall, aiStatus, trustedDataBlock, AI_VERSION } from "@/lib/ai";
import { z } from "zod";

/**
 * POST /api/ai/translate — job posts / messages EN ↔ አማርኛ.
 * Always labeled "machine translation" with the original visible — the
 * UI contract. No provider → honest "translation not available" fallback.
 */

const schema = z.object({ text: z.string().min(1).max(1000), to: z.enum(["en", "am"]) });

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  const ip = clientIp(req.headers);
  if (!(await dbRateLimit(`ai-tr:${user.id}:${ip}`, 30, 3600_000)).ok) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }
  const body = schema.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "INVALID" }, { status: 400 });

  const status = aiStatus();
  const result = await aiCall({
    feature: "translateAssist",
    userId: user.id,
    system: `You are a translation helper for Ethiopia's Tatari marketplace. Translate the given text ${
      body.data.to === "am" ? "into natural Amharic (አማርኛ)" : "into clear simple English"
    }. Keep numbers and place names exact. Do NOT add explanations. Reply ONLY with the translation.`,
    user: trustedDataBlock(body.data.text, "TEXT TO TRANSLATE"),
    maxTokens: 400,
    temperature: 0.2,
    fallback: () => "",
    parse: (raw) => (raw && raw.trim() ? raw.trim() : null),
  });

  return NextResponse.json({
    translation: result.value,
    available: result.provider !== "rule-based",
    provider: result.provider,
    version: AI_VERSION,
    llmConnected: status.connected,
  });
}
