import { NextResponse, type NextRequest } from "next/server";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import type { AiFeature } from "@/lib/ai";

const FEATURES: AiFeature[] = ["assistant", "quickPostAssist", "translateAssist", "profileCoach", "adminInsight"];

export async function POST(req: NextRequest) {
  if (!isDbConfigured()) return NextResponse.json({ error: "DB_UNCONFIGURED" }, { status: 503 });
  const user = await getSessionUser();
  if (!user || !can(user.role, "ai.manage")) return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });

  const body = (await req.json().catch(() => null)) as { feature?: string; enabled?: boolean } | null;
  if (!body?.feature || !FEATURES.includes(body.feature as AiFeature) || typeof body.enabled !== "boolean") {
    return NextResponse.json({ error: "INVALID" }, { status: 400 });
  }

  const before = await safeDb(() => prisma.featureFlag.findUnique({ where: { key: `ai:${body.feature}` }, select: { enabled: true } }));
  await prisma.featureFlag.upsert({
    where: { key: `ai:${body.feature}` },
    create: { key: `ai:${body.feature}`, enabled: body.enabled, description: `AI feature switch — ${body.feature}` },
    update: { enabled: body.enabled },
  });
  await audit({ action: "CONFIG", entity: "FeatureFlag", entityId: `ai:${body.feature}`, actorId: user.id, before: before ?? null, after: { enabled: body.enabled } });
  return NextResponse.json({ ok: true });
}
