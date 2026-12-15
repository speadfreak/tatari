"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import {
  createSession,
  destroySession,
  findUserForLogin,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { loginSchema, registerSchema } from "@/lib/validation";
import { rateLimit, clientIp, dbRateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { ADMIN_ROLES } from "@/lib/rbac";

export type AuthState = { error?: string; ok?: boolean } | null;

async function rateKey(): Promise<string> {
  const h = await headers();
  return clientIp(h);
}

function dashboardFor(role: string): string {
  if (role === "WORKER" || role === "AGENT") return "/app/worker";
  if (role === "EMPLOYER_OWNER") return "/app/business";
  if (role === "CUSTOMER") return "/app/customer";
  if (ADMIN_ROLES.includes(role as (typeof ADMIN_ROLES)[number])) return "/admin";
  return "/";
}

/**
 * Resolve where to go after login. The `next` hint is honored only when it
 * is a known safe destination AND the role is allowed there — admins keep
 * /admin to themselves, everyone else lands in their own workspace.
 */
function destinationFor(role: string, next?: string | null): string {
  const fallback = dashboardFor(role);
  const hint = (next ?? "").trim();
  if (!hint) return fallback;
  if (hint === "dashboard") return "/dashboard";
  if (hint === "admin") {
    return ADMIN_ROLES.includes(role as (typeof ADMIN_ROLES)[number]) ? "/admin" : fallback;
  }
  if (hint === "app") return fallback;
  // Explicit paths: only same-app relative paths, never external.
  if (hint.startsWith("/") && !hint.startsWith("//") && !hint.includes("\\")) {
    const isAdminPath = hint === "/admin" || hint.startsWith("/admin/");
    const isAdmin = ADMIN_ROLES.includes(role as (typeof ADMIN_ROLES)[number]);
    if (!isAdminPath || isAdmin) return hint;
  }
  return fallback;
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };

  const ip = await rateKey();
  const rl = rateLimit(`login:${ip}`, 8, 10 * 60_000);
  if (!rl.ok) return { error: "RATE_LIMITED" };

  const parsed = loginSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "INVALID" };

  // Shared-store lockout (works across serverless instances): 5 failed
  // attempts per identifier+IP per 15 min → honest temporary lock.
  const lock = await dbRateLimit(`login-lock:${parsed.data.identifier.toLowerCase()}:${ip}`, 5, 15 * 60_000);
  if (!lock.ok) return { error: "LOCKED" };

  const user = await findUserForLogin(parsed.data.identifier);
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash)) || !user.isActive) {
    await dbRateLimit(`login-lock:${parsed.data.identifier.toLowerCase()}:${ip}`, 99, 15 * 60_000);
    await audit({ action: "LOGIN_FAILED", entity: "User", entityId: parsed.data.identifier, ip });
    return { error: "INVALID" };
  }

  const h = await headers();
  await createSession(user.id, h.get("user-agent") ?? undefined);
  await audit({ action: "LOGIN", entity: "User", entityId: user.id, actorId: user.id, ip });
  redirect(destinationFor(user.role, typeof formData.get("next") === "string" ? (formData.get("next") as string) : null));
}

export async function registerAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  if (!isDbConfigured()) return { error: "DB_UNCONFIGURED" };

  const ip = await rateKey();
  if (!rateLimit(`register:${ip}`, 5, 30 * 60_000).ok) return { error: "RATE_LIMITED" };

  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    username: formData.get("username") ?? "",
    email: formData.get("email") ?? "",
    phone: formData.get("phone") ?? "",
    password: formData.get("password"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { error: "INVALID" };
  const d = parsed.data;

  // uniqueness check
  const clash = await safeDb(() =>
    prisma.user.findFirst({
      where: {
        OR: [
          ...(d.username ? [{ username: d.username }] : []),
          ...(d.email ? [{ email: d.email }] : []),
          ...(d.phone ? [{ phone: d.phone.replace(/\s/g, "") }] : []),
        ],
      },
      select: { id: true },
    }),
  );
  if (clash) return { error: "TAKEN" };

  const created = await safeDb(async () =>
    prisma.user.create({
      data: {
        name: d.name,
        username: d.username || undefined,
        email: d.email || undefined,
        phone: d.phone ? d.phone.replace(/\s/g, "") : undefined,
        passwordHash: await hashPassword(d.password),
        role: d.role,
        ...(d.role === "WORKER" ? { workerProfile: { create: {} } } : {}),
        ...(d.role === "CUSTOMER" ? { customerProfile: { create: {} } } : {}),
        ...(d.role === "AGENT" ? { workerProfile: { create: {} } } : {}),
        ...(d.role === "EMPLOYER_OWNER"
          ? {
              ownedOrgs: {
                create: { name: `${d.name}'s organization` },
              },
            }
          : {}),
      },
    }),
  );
  if (!created) return { error: "DB_ERROR" };

  const h = await headers();
  await createSession(created.id, h.get("user-agent") ?? undefined);
  await audit({ action: "CREATE", entity: "User", entityId: created.id, actorId: created.id, after: { role: d.role }, ip });
  redirect(dashboardFor(d.role));
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}
