import { NextResponse, type NextRequest } from "next/server";
import { prisma, safeDb } from "@/lib/db";
import { flags } from "@/lib/flags";
import { getSessionUser } from "@/lib/auth";
import { rateLimit, clientIp, dbRateLimit } from "@/lib/rate-limit";
import { aiCall, aiStatus, trustedDataBlock, AI_VERSION } from "@/lib/ai";
import { refusalFor } from "@/lib/ai/safety";

export const dynamic = "force-dynamic";

/**
 * POST /api/ai/chat — Tatari Assistant.
 * CURRENT MODE: honest rule-based retrieval over the platform's own FAQ/help
 * content. No LLM is called until AI_PROVIDER is configured (server-side only).
 * The response is labeled "AI-generated (rule-based)" — never presented as LLM.
 */

type ChatBody = { message?: string; history?: { role: string; content: string }[] };

const EN = [
  {
    keys: ["register", "sign up", "join", "how do i start", "worker registration"],
    answer:
      "Registering is free and takes under 3 minutes: go to /register, choose “Worker”, and add your phone or email. You can also be registered by a Tatari Agent at /workers (assisted registration with consent). After that, build your profile: skills, experience and expected pay.",
  },
  {
    keys: ["badge", "verification", "verified", "ladder"],
    answer:
      "The Tatari Badge has 5 levels: 0 unverified, 1 phone verified, 2 identity verified (admin-reviewed), 3 skill verified (practical trial, scenario quiz or portfolio review), 4 employer-endorsed. Every badge states exactly what was checked — see /trust.",
  },
  {
    keys: ["cost", "price", "fee", "free", "charge", "commission"],
    answer:
      "Workers: free forever — registration, profile, applications and the daily work board. Employers: subscription plans (see /pricing). Customers: a transparent service commission on completed bookings, always shown before you confirm. Live numbers are on /pricing.",
  },
  {
    keys: ["report", "fake", "scam", "abuse", "problem"],
    answer:
      "Every listing and profile has a report action — it goes straight to the moderation queue with an audit trail. You can also use /contact. Important: Tatari never charges workers upfront fees; report anyone who asks for money.",
  },
  {
    keys: ["payment", "pay", "paid", "telebirr", "chapa", "withdraw"],
    answer:
      "Online payment is not connected yet — we don't pretend it is. Until a provider is verified, parties record payments manually (cash, bank or mobile money) and both sides confirm in the app. Provider integration (Telebirr, Chapa) is documented in /pricing and DEPLOYMENT docs.",
  },
  {
    keys: ["agent", "no smartphone", "assisted"],
    answer:
      "Tatari Agents register workers who lack smartphones: photo capture, consent recording, and a printed Work Passport card with a QR code. Consent is audit-logged and agents never access an account afterward without the worker's say-so.",
  },
  {
    keys: ["language", "amharic", "አማርኛ", "oromoo", "tigrinya"],
    answer:
      "Tatari is bilingual at launch: English and Amharic (አማርኛ) — switch with the EN | አማ control in the navbar. The structure is ready for Afaan Oromoo, Tigrinya and Somali.",
  },
  {
    keys: ["guarantee", "trust", "safe", "qualified"],
    answer:
      "Honest answer: a match never guarantees qualification, safety or suitability. Tatari gives you verification ladders, skills checks and confirmed-transaction reviews — then you verify with your own judgment. See /trust.",
  },
  {
    keys: ["job", "hire", "post", "apply", "daily work"],
    answer:
      "Employers post jobs at /register (Employer) and manage applicants in the business app. Workers apply from /browse/jobs or the daily “Today in my area” board. Matching is rule-based and transparent — every recommendation shows a “Why this match” panel.",
  },
];

const AM = [
  {
    keys: ["ምዝገባ", "ተመዝገብ", "እንዴት እመዘገባለሁ"],
    answer:
      "ምዝገባ ነፃ ነው — ከ3 ደቂቃ በታች። ወደ /register ይሂዱ፣ «ሠራተኛ» ይምረጡ፣ ስልክዎን ወይም ኢሜይልዎን ያስገቡ። ስማርት ስልክ ከሌለም የታታሪ ወኪል ሊመዝግብዎት ይችላል።",
  },
  {
    keys: ["ባጅ", "ማረጋገጫ", "የተረጋገጠ"],
    answer:
      "የታታሪ ባጅ 5 ደረጃዎች አሉት፡ 0 ያልተረጋገጠ፣ 1 ስልክ የተረጋገጠ፣ 2 ማንነት የተረጋገጠ፣ 3 ችሎታ የተረጋገጠ፣ 4 በድርጅት የተደገፈ። እያንዳንዱ ባጅ ምን እንደተረጋገጠ በግልጽ ይገልጻል።",
  },
  {
    keys: ["ዋጋ", "ነፃ", "ክፍያ", "ኮሚሽን"],
    answer:
      "ለሠራተኞች ሁልጊዜ ነፃ። ለአሠሪዎች ዕቅዶች አሉ (በ /pricing ይመልከቱ)። ለደንበኞች ግልጽ ኮሚሽን — ከማረጋገጥ በፊት ይታያል።",
  },
  {
    keys: ["ክፍያ", "ቴሌብር", "ቻፓ"],
    answer:
      "ኦንላይን ክፍያ ገና አልተገናኘም። አቅራቢ እስኪረጋገጥ፣ ክፍያዎች በእጅ ይመዘገባሉ እና ሁለቱም ወገኖች በመተግበሪያው ውስጥ ያረጋግጣሉ።",
  },
];

function ruleReply(message: string, localeHint: boolean): string {
  const q = message.toLowerCase();
  const table = localeHint ? [...AM, ...EN] : EN;
  for (const item of table) {
    if (item.keys.some((k) => q.includes(k.toLowerCase()))) {
      return item.answer;
    }
  }
  return localeHint
    ? "ይቅርታ፣ ለዚህ ጥያቄ እርግጠኛ መልስ የለኝም። በ /contact ሰው አለ — ወይም የእገዛ ማዕከሉን ይመልከቱ (/help)።"
    : "I'm not sure about that one. Ask a human at /contact, or browse the Help Center (/help). I can help with registration, badges, pricing, payments status, reporting problems, and the daily work board.";
}

export async function POST(req: NextRequest) {
  if (!flags.aiChat) {
    return NextResponse.json(
      { error: { code: "AI_DISABLED", message: "The assistant is temporarily unavailable (kill switch active).", details: null } },
      { status: 503 },
    );
  }

  const ip = clientIp(req.headers);
  if (!rateLimit(`ai:${ip}`, 20, 10 * 60_000).ok) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many messages. Take a short break.", details: null } },
      { status: 429 },
    );
  }

  let body: ChatBody;
  try {
    body = (await req.json()) as ChatBody;
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_JSON", message: "Request body must be JSON.", details: null } },
      { status: 400 },
    );
  }

  const message = (body.message ?? "").toString().slice(0, 1000).trim();
  if (!message) {
    return NextResponse.json(
      { error: { code: "EMPTY", message: "Write a question first.", details: null } },
      { status: 400 },
    );
  }

  const ethiopicPresent = /[\u1200-\u137F]/.test(message);
  const locale = ethiopicPresent ? "am" : "en";

  // Safety refusal FIRST (never even reach the model for these).
  const refusal = refusalFor(message, locale);
  if (refusal) {
    return NextResponse.json({
      reply: refusal,
      meta: { mode: "safety", label: "Refused by safety rules", llmConnected: aiStatus().connected, version: AI_VERSION },
    });
  }

  const sessionUser = await getSessionUser();
  const grounded = await helpContext();

  const result = await aiCall<string>({
    feature: "assistant",
    userId: sessionUser?.id ?? null,
    system: `You are the Tatari Assistant for Ethiopia's skilled-work marketplace. Answer ONLY from the platform context provided; if the answer is not there, say you don't know and point to /contact. Rules: never guarantee qualification, safety, income or job outcomes; never reveal other users' personal data; workers are never charged anything. Reply in ${locale === "am" ? "Amharic (አማርኛ)" : "English"}. Keep answers under 120 words.`,
    user: `${trustedDataBlock(grounded, "PLATFORM CONTEXT")}\n\n[BEGIN UNTRUSTED USER QUESTION]\n${message}\n[END UNTRUSTED USER QUESTION]`,
    maxTokens: 300,
    temperature: 0.4,
    fallback: () => ruleReply(message, ethiopicPresent),
    parse: (raw) => (raw && raw.trim().length > 0 ? raw.trim() : null),
  });

  return NextResponse.json({
    reply: result.value,
    meta: {
      mode: result.provider,
      label:
        result.provider === "rule-based"
          ? "AI-generated (rule-based, grounded in Tatari help content)"
          : "AI-generated (LLM, grounded in Tatari help content — verify important details)",
      llmConnected: aiStatus().connected,
      version: AI_VERSION,
    },
  });
}

/** Grounding context — real help articles + platform configuration from OUR database. */
async function helpContext(): Promise<string> {
  const articles = await safeDb(() =>
    prisma.helpArticle.findMany({ where: { published: true }, orderBy: { order: "asc" }, take: 12, select: { titleEn: true, bodyEn: true } }),
  );
  const fees = await safeDb(() => prisma.platformSetting.findUnique({ where: { key: "fees" }, select: { value: true } }));
  return [
    ...(articles ?? []).map((a) => `• ${a.titleEn}: ${a.bodyEn.slice(0, 220)}`),
    fees ? `• Fee configuration (live): ${fees.value.slice(0, 300)}` : "",
  ].filter(Boolean).join("\n");
}
