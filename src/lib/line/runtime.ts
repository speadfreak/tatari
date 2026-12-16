/**
 * Tatari Line — runtime: sessions, identity linking, effect execution.
 *
 * The pure state machine (menu.ts) says WHAT to do; this module does it
 * against the database. Every sensitive effect is audited. Rate limiting
 * and abuse protection run at the webhook boundary AND here (per address).
 */
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { audit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { notifyUser } from "@/lib/notify-queue";
import {
  handleLineInput,
  mainMenu,
  type LineEffect,
  type LineLang,
  type LineStepResult,
} from "./menu";

const SESSION_TTL_MIN = 20;

export type LineContext = {
  channel: "TELEGRAM" | "SMS" | "USSD" | "WHATSAPP";
  address: string;
  displayId: string; // redacted address for logs
};

function identityKey(ctx: LineContext): string {
  return `${ctx.channel}:${ctx.address}`;
}

export function redactAddress(address: string): string {
  if (address.length <= 4) return "****";
  return `${address.slice(0, 2)}****${address.slice(-2)}`;
}

/* ------------------------------ OTP linking ---------------------------- */

const OTP_TTL_MIN = 15;

export async function createLinkCode(userId: string, channel: "TELEGRAM" | "SMS"): Promise<{ code?: string; error?: string }> {
  if (!isDbConfigured) return { error: "DB_UNAVAILABLE" };
  const code = Math.random().toString(36).slice(2, 8).toUpperCase();
  await safeDb(() =>
    prisma.platformSetting.upsert({
      where: { key: `line:link:${userId}:${channel}` },
      create: { key: `line:link:${userId}:${channel}`, value: JSON.stringify({ code, at: new Date().toISOString() }) },
      update: { value: JSON.stringify({ code, at: new Date().toISOString() }) },
    }),
  );
  await audit({ action: "CONFIG", entity: "LineLinkCode", entityId: userId, after: { channel } });
  return { code };
}

async function consumeLinkCode(code: string, channel: "TELEGRAM" | "SMS"): Promise<string | null> {
  // Codes are stored per-user; scan the small set (codes are 6 chars, rate-limited).
  const settings = await safeDb(() =>
    prisma.platformSetting.findMany({ where: { key: { startsWith: `line:link:` } } }),
  );
  if (!settings) return null;
  for (const s of settings) {
    try {
      const v = JSON.parse(s.value) as { code: string; at: string };
      if (v.code !== code) continue;
      if (Date.now() - new Date(v.at).getTime() > OTP_TTL_MIN * 60_000) continue;
      const userId = s.key.split(":")[2];
      await safeDb(() => prisma.platformSetting.delete({ where: { key: s.key } }));
      return userId;
    } catch {
      continue;
    }
  }
  return null;
}

/* ------------------------------- Sessions ------------------------------ */

async function loadSession(key: string): Promise<{ state: string; data: Record<string, unknown>; lang: LineLang } | null> {
  const s = await safeDb(() => prisma.lineSession.findUnique({ where: { identityKey: key } }));
  if (!s) return null;
  if (s.expiresAt < new Date()) {
    await safeDb(() => prisma.lineSession.delete({ where: { id: s.id } }).catch(() => null));
    return null;
  }
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(s.data) as Record<string, unknown>;
  } catch {
    data = {};
  }
  return { state: s.state, data, lang: (data.lang as LineLang) ?? "am" };
}

async function saveSession(key: string, result: LineStepResult, lang: LineLang): Promise<void> {
  const expiresAt = new Date(Date.now() + SESSION_TTL_MIN * 60_000);
  await safeDb(() =>
    prisma.lineSession.upsert({
      where: { identityKey: key },
      create: { identityKey: key, state: result.state, data: JSON.stringify({ ...result.data, lang }), expiresAt },
      update: { state: result.state, data: JSON.stringify({ ...result.data, lang }), expiresAt },
    }),
  );
}

/* ------------------------------- Identity ------------------------------ */

async function getIdentity(ctx: LineContext) {
  return safeDb(() =>
    prisma.lineIdentity.findUnique({
      where: { channel_address: { channel: ctx.channel, address: ctx.address } },
      select: { id: true, userId: true, verified: true, language: true, optedOut: true },
    }),
  );
}

/* --------------------------- Effect execution -------------------------- */

async function executeEffects(effects: LineEffect[], ctx: LineContext, identityId: string, lang: LineLang): Promise<string[]> {
  const out: string[] = [];
  for (const effect of effects) {
    switch (effect.type) {
      case "SET_LANG": {
        await safeDb(() => prisma.lineIdentity.update({ where: { id: identityId }, data: { language: effect.lang } }));
        break;
      }
      case "STOP": {
        await safeDb(() =>
          prisma.lineIdentity.update({ where: { id: identityId }, data: { optedOut: true } }).catch(() => null),
        );
        await safeDb(() =>
          prisma.lineOptOut.upsert({
            where: { channel_address: { channel: ctx.channel, address: ctx.address } },
            create: { channel: ctx.channel, address: ctx.address, reason: "USER_STOP" },
            update: {},
          }),
        );
        await audit({ action: "CONFIG", entity: "LineOptOut", entityId: identityId });
        break;
      }
      case "REGISTER": {
        // Find or create the user by the channel address (phone-based for SMS/USSD)
        const identity = await safeDb(() =>
          prisma.lineIdentity.findUnique({ where: { id: identityId }, select: { address: true, userId: true } }),
        );
        if (!identity) break;
        let userId = identity.userId;
        if (!userId) {
          const phone = ctx.channel === "TELEGRAM" ? null : ctx.address;
          const existing = phone
            ? await safeDb(() => prisma.user.findUnique({ where: { phone }, select: { id: true } }))
            : null;
          if (existing) {
            userId = existing.id;
          } else {
            const created = await safeDb(() =>
              prisma.user.create({
                data: {
                  name: effect.name || "Tatari worker",
                  phone,
                  role: "WORKER",
                  language: lang,
                },
                select: { id: true },
              }),
            );
            userId = created?.id ?? null;
          }
        }
        if (!userId) {
          out.push(lang === "am" ? "ምዝገባው አልተሳካም። እባክዎ እንደገና ይሞክሩ።" : "Registration failed — please try again.");
          break;
        }
        // Minimal worker profile: the web app is used to enrich it later.
        await safeDb(() =>
          prisma.workerProfile.upsert({
            where: { userId },
            create: { userId, subCity: effect.subCity },
            update: { subCity: effect.subCity },
          }),
        );
        // Link the registered trade as a worker skill when it exists in the taxonomy
        const skill = await safeDb(() =>
          prisma.skill.findUnique({ where: { slug: effect.tradeSlug }, select: { id: true } }),
        );
        const profile = await safeDb(() =>
          prisma.workerProfile.findUnique({ where: { userId }, select: { id: true } }),
        );
        if (skill && profile) {
          await safeDb(() =>
            prisma.workerSkill.upsert({
              where: { workerId_skillId: { workerId: profile.id, skillId: skill.id } },
              create: { workerId: profile.id, skillId: skill.id, level: 1 },
              update: {},
            }),
          );
        }
        await safeDb(() =>
          prisma.lineIdentity.update({
            where: { id: identityId },
            data: { userId, verified: true, linkedAt: new Date() },
          }),
        );
        await audit({ action: "CREATE", entity: "LineRegistration", entityId: userId, after: { trade: effect.tradeSlug, subCity: effect.subCity, channel: ctx.channel } });
        break;
      }
      case "LINK": {
        const userId = await consumeLinkCode(effect.code, ctx.channel === "USSD" || ctx.channel === "SMS" ? "SMS" : "TELEGRAM");
        if (!userId) {
          out.push(
            lang === "am"
              ? "ኮዱ ትክክል አይደለም ወይም ጊዜው አልፏል። በድረ-ገጹ መለያዎ ውስጥ አዲስ ኮድ ይውሰዱ።"
              : "That code is invalid or expired. Get a fresh code from your Tatari web profile.",
          );
          break;
        }
        await safeDb(() =>
          prisma.lineIdentity.update({
            where: { id: identityId },
            data: { userId, verified: true, linkedAt: new Date() },
          }),
        );
        await audit({ action: "CONFIRM", entity: "LineIdentityLink", entityId: identityId, actorId: userId });
        out.push(lang === "am" ? "መለያዎ ተጣምሯል!" : "Your Tatari ID is linked!");
        break;
      }
      case "SET_AVAILABLE": {
        const identity = await safeDb(() =>
          prisma.lineIdentity.findUnique({ where: { id: identityId }, select: { userId: true } }),
        );
        if (!identity?.userId) break;
        const workerId: string = identity.userId;
        const until = effect.hours > 0 ? new Date(Date.now() + effect.hours * 3_600_000) : null;
        await safeDb(() =>
          prisma.workerAvailability.upsert({
            where: { workerId },
            create: { workerId, availableUntil: until },
            update: { workerId, availableUntil: until },
          }),
        );
        break;
      }
      case "LIST_JOBS": {
        const identity = await safeDb(() =>
          prisma.lineIdentity.findUnique({ where: { id: identityId }, select: { userId: true } }),
        );
        if (!identity?.userId) break;
        const listWorkerId: string = identity.userId;
        if (effect.myJobs) {
          const claims = await safeDb(() =>
            prisma.quickJobClaim.findMany({
              where: { workerId: listWorkerId },
              orderBy: { createdAt: "desc" },
              take: 5,
              select: { status: true, job: { select: { payAmount: true, payPeriod: true, subCity: true } } },
            }),
          );
          if (!claims || claims.length === 0) {
            out.push(lang === "am" ? "ገና ስራ አልወሰዱም።" : "You haven't claimed any jobs yet.");
          } else {
            out.push(
              claims
                .map((c, i) => {
                  const st =
                    c.status === "CLAIMED" ? (lang === "am" ? "የወሰዱት" : "claimed") :
                    c.status === "CONFIRMED" ? (lang === "am" ? "ተረጋግጧል" : "confirmed") :
                    c.status === "NO_SHOW" ? (lang === "am" ? "አልመጣም" : "no-show") :
                    c.status === "DECLINED" ? (lang === "am" ? "አልተቀበለም" : "declined") :
                    c.status === "WITHDRAWN" ? (lang === "am" ? "ተሰርዟል" : "withdrawn") : c.status;
                  return `${i + 1}. ${st} — ${c.job.payAmount} ETB/${c.job.payPeriod.toLowerCase()} ${c.job.subCity ?? ""}`;
                })
                .join("\n") + (lang === "am" ? "\n\nክፍያዎች በሁለት ጎን ማረጋገጫ ይመዘገባሉ።" : "\n\nPayments are recorded with two-sided confirmation."),
            );
          }
        } else {
          const jobs = await safeDb(() =>
            prisma.quickJob.findMany({
              where: { status: "OPEN" },
              orderBy: { createdAt: "desc" },
              take: 3,
              select: { id: true, payAmount: true, payPeriod: true, subCity: true, claimingUntil: true },
            }),
          );
          if (!jobs || jobs.length === 0) {
            out.push(lang === "am" ? "አሁን ክፍት ስራ የለም። ዝግጁ ከሆኑ እናሳውቋለን።" : "No open jobs right now. Stay available and we'll alert you.");
          } else {
            out.push(
              jobs.map((j, i) => `${i + 1}. ${j.payAmount} ETB/${j.payPeriod.toLowerCase()} — ${j.subCity ?? ""}`).join("\n"),
            );
            // Store job ids in the session so the next numeric reply claims one.
            await safeDb(() =>
              prisma.lineSession.update({
                where: { identityKey: identityKey(ctx) },
                data: { data: JSON.stringify({ claimableIds: jobs.map((j) => j.id), lang }) },
              }).catch(() => null),
            );
            out.push(lang === "am" ? "ለመውሰድ ቁጥሩን ይላኩ (ለምሳሌ፦ 1)።" : "Reply with the number to claim (e.g. 1).");
          }
        }
        break;
      }
      case "CLAIM": {
        const identity = await safeDb(() =>
          prisma.lineIdentity.findUnique({ where: { id: identityId }, select: { userId: true } }),
        );
        if (!identity?.userId) break;
        const claimWorkerId: string = identity.userId;
        const job = await safeDb(() =>
          prisma.quickJob.findUnique({ where: { id: effect.jobId }, select: { id: true, status: true, claimingUntil: true } }),
        );
        if (!job || job.status !== "OPEN" || (job.claimingUntil && job.claimingUntil < new Date())) {
          out.push(lang === "am" ? "ይህ ስራ አሁን ክፍት አይደለም።" : "That job is no longer open.");
          break;
        }
        const created = await safeDb(() =>
          prisma.quickJobClaim.create({
            data: { jobId: job.id, workerId: claimWorkerId, matchScore: 0.5, matchReasons: JSON.stringify(["Line claim"]) },
          }).catch(() => null),
        );
        if (created) {
          await audit({ action: "CLAIM", entity: "QuickJobClaim", entityId: created.id, actorId: claimWorkerId });
          out.push(lang === "am" ? "ስራው ተወስዷል! ማረጋገጫ ሲመጣ እናሳውቋለን።" : "Job claimed! You'll be notified when the employer confirms.");
        } else {
          out.push(lang === "am" ? "ስራው ቀድሞ ተውሏል።" : "Someone already claimed this slot.");
        }
        break;
      }
      case "CHECK_IN": {
        const identity = await safeDb(() =>
          prisma.lineIdentity.findUnique({ where: { id: identityId }, select: { userId: true } }),
        );
        if (!identity?.userId) break;
        const checkinWorkerId: string = identity.userId;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const memberships = await safeDb(() =>
          prisma.crewMember.findMany({
            where: { userId: checkinWorkerId, active: true },
            select: { id: true, crewId: true, crew: { select: { project: { select: { name: true } } } } },
          }),
        );
        if (!memberships || memberships.length === 0) {
          out.push(lang === "am" ? "ዛሬ በታታሪ የተመዘገበ ስራ የለም።" : "No Tatari work shift today.");
          break;
        }
        const shifts = await safeDb(() =>
          prisma.shift.findMany({
            where: { crewId: { in: memberships.map((m) => m.crewId) }, date: { gte: today, lt: new Date(today.getTime() + 86_400_000) } },
            select: { id: true, crewId: true },
          }),
        );
        const shiftByCrew = new Map((shifts ?? []).map((s) => [s.crewId, s.id]));
        let any = false;
        for (const m of memberships) {
          const shiftId = shiftByCrew.get(m.crewId);
          if (!shiftId) continue;
          const existing = await safeDb(() =>
            prisma.attendanceRecord.findUnique({ where: { shiftId_crewMemberId: { shiftId, crewMemberId: m.id } }, select: { id: true } }),
          );
          if (existing) continue;
          const now = new Date();
          const lateMinutes = now.getHours() >= 8 ? (now.getHours() - 8) * 60 + now.getMinutes() : 0;
          await safeDb(() =>
            prisma.attendanceRecord.create({
              data: {
                shiftId,
                crewMemberId: m.id,
                status: lateMinutes > 30 ? "LATE" : "PRESENT",
                checkInAt: now,
                method: ctx.channel === "TELEGRAM" ? "TELEGRAM" : "LINE_CODE",
                lateMinutes: lateMinutes > 0 ? lateMinutes : null,
              },
            }),
          );
          any = true;
          await audit({ action: "CREATE", entity: "AttendanceRecord", entityId: shiftId, actorId: checkinWorkerId, after: { method: ctx.channel } });
        }
        if (any) {
          out.push(lang === "am" ? "መገኘትዎ ተመዝግቧል።" : "You're checked in.");
        } else {
          out.push(lang === "am" ? "መገኘትዎ ቀድሞ ተመዝግቧል።" : "Already checked in today.");
        }
        break;
      }
      case "UNSAFE_ALERT": {
        const identity = await safeDb(() =>
          prisma.lineIdentity.findUnique({ where: { id: identityId }, select: { id: true, userId: true } }),
        );
        await audit({
          action: "SAFETY",
          entity: "LineUnsafeAlert",
          entityId: identityId,
          actorId: identity?.userId ?? null,
          after: { channel: ctx.channel, note: effect.note ?? null },
        });
        // Alert admins through the existing notification queue (best-effort).
        if (identity?.userId) {
          const admins = await safeDb(() =>
            prisma.user.findMany({
              where: { role: { in: ["SUPER_ADMIN", "ADMIN", "SUPPORT"] }, isActive: true },
              select: { id: true },
              take: 20,
            }),
          );
          for (const admin of admins ?? []) {
            await notifyUser({
              userId: admin.id,
              event: "UNSAFE_REPORT",
              title: "Line safety alert",
              body: `A worker sent UNSAFE over ${ctx.channel.toLowerCase()}${effect.note ? `: "${effect.note}"` : ""}. Tatari is not an emergency service — follow up immediately.`,
              link: "/admin/line",
              dedupeKey: `line-unsafe:${identity.id}:${new Date().toISOString().slice(0, 13)}`,
            });
          }
        }
        out.push(
          lang === "am"
            ? "የደህንነት ማሳሰቢያዎ ወደ ታታሪ ቡድን ተልኳል። ከፍተኛ አደጋ ከሆነ 907 ይደውሉ።"
            : "Your safety note reached the Tatari team. For a real emergency call 907.",
        );
        break;
      }
      default:
        break;
    }
  }
  return out;
}

/* ------------------------------ Main entry ----------------------------- */

export type LineInboundResult = {
  ok: boolean;
  status: number;
  reply?: string;
  error?: string;
};

export async function handleInboundMessage(
  ctx: LineContext,
  text: string,
  opts?: { adminBypass?: boolean },
): Promise<LineInboundResult> {
  if (!isDbConfigured) {
    return { ok: false, status: 503, error: "DB_UNAVAILABLE" };
  }

  // Abuse protection: per-address rate limit (per-instance store; honest,
  // documented limitation — the DB limiter on web actions is the stronger gate).
  const limited = rateLimit(`line:in:${ctx.channel}:${ctx.address}`, 20, 60_000);
  if (!limited.ok) {
    await safeDb(() =>
      prisma.lineMessageLog.create({
        data: { channel: ctx.channel, identityKey: identityKey(ctx), direction: "IN", body: "(rate limited)", redacted: true, status: "BLOCKED" },
      }),
    );
    return { ok: true, status: 200, reply: "Too many messages. Wait a minute." };
  }

  let identity = await getIdentity(ctx);
  if (!identity) {
    identity = await safeDb(() =>
      prisma.lineIdentity.create({
        data: { channel: ctx.channel, address: ctx.address, language: "am" },
        select: { id: true, userId: true, verified: true, language: true, optedOut: true },
      }),
    );
  }
  if (!identity) return { ok: false, status: 500, error: "IDENTITY_CREATE_FAILED" };

  if (identity.optedOut && text.trim().toUpperCase() !== "START") {
    await safeDb(() =>
      prisma.lineMessageLog.create({
        data: { channel: ctx.channel, identityKey: identityKey(ctx), direction: "IN", body: "(opted out)", redacted: true, status: "OPTED_OUT" },
      }),
    );
    return { ok: true, status: 200 }; // silent — no reply to opted-out users
  }

  // Log inbound (redacted in admin views by default)
  await safeDb(() =>
    prisma.lineMessageLog.create({
      data: { channel: ctx.channel, identityKey: identityKey(ctx), direction: "IN", body: text.slice(0, 500) },
    }),
  );

  const session = await loadSession(identityKey(ctx));
  const lang = ((session?.lang ?? identity.language) as LineLang) === "en" ? "en" : "am";
  const uid: string | null = identity.userId;
  const user = uid
    ? await safeDb(() => prisma.user.findUnique({ where: { id: uid }, select: { name: true } }))
    : null;

  // Session data may carry claimable job ids → numeric replies map to claims
  const claimableIds = Array.isArray(session?.data?.claimableIds) ? (session.data.claimableIds as string[]) : [];
  let result = handleLineInput(session?.state ?? "MENU", session?.data ?? {}, text, {
    lang,
    verified: identity.verified,
    name: user?.name ?? null,
  });

  // Numeric reply while a job list is on screen → claim
  if (
    result.state === "MENU" &&
    result.effects.length === 0 &&
    /^\d+$/.test(text.trim()) &&
    claimableIds.length > 0
  ) {
    const idx = Number(text.trim()) - 1;
    if (idx >= 0 && idx < claimableIds.length) {
      result = {
        ...result,
        reply: lang === "am" ? "እየወሰድኩ ነው…" : "Claiming…",
        effects: [{ type: "CLAIM", jobId: claimableIds[idx] }],
      };
    }
  }

  await saveSession(identityKey(ctx), result, lang);
  const extra = await executeEffects(result.effects, ctx, identity.id, lang);

  // Refresh identity state if linking/registration changed it
  const refreshed = await getIdentity(ctx);
  const nowVerified = refreshed?.verified ?? identity.verified;
  if (extra.length > 0 && nowVerified && (result.state === "MENU")) {
    result = { ...result, reply: `${result.reply}\n\n${extra.join("\n")}\n\n${mainMenu(lang, true)}` };
  } else if (extra.length > 0) {
    result = { ...result, reply: `${result.reply}\n\n${extra.join("\n")}` };
  }

  await safeDb(() =>
    prisma.lineMessageLog.create({
      data: { channel: ctx.channel, identityKey: identityKey(ctx), direction: "OUT", body: result.reply.slice(0, 1000), status: "QUEUED" },
    }),
  );

  return { ok: true, status: 200, reply: result.reply };
}
