import { createHash, randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma, safeDb } from "./db";
import type { Role, User } from "@prisma/client";
import { ADMIN_ROLES, can, type Permission } from "./rbac";

const scrypt = promisify(_scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
) => Promise<Buffer>;

export const SESSION_COOKIE = "tatari_session";
const SESSION_DAYS = 30;
const SCRYPT_KEYLEN = 64;

// ---------- Passwords (scrypt, per-user salt, no native deps) ----------

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, SCRYPT_KEYLEN);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  if (!stored) return false;
  const [scheme, saltHex, hashHex] = stored.split(":");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const hash = await scrypt(password, Buffer.from(saltHex, "hex"), SCRYPT_KEYLEN);
  const expected = Buffer.from(hashHex, "hex");
  return hash.length === expected.length && timingSafeEqual(hash, expected);
}

// ---------- Sessions (opaque token, hashed at rest, httpOnly cookie) ----------

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string, userAgent?: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt, userAgent },
  });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await safeDb(() => prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } }));
  }
  jar.delete(SESSION_COOKIE);
}

/** Returns the signed-in user or null. Safe when the DB is not configured. */
export async function getSessionUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return safeDb(async () => {
    const session = await prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: true },
    });
    if (!session) return null;
    if (session.expiresAt < new Date()) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
      return null;
    }
    if (!session.user.isActive) return null;
    return session.user;
  });
}

// ---------- Guards ----------

export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=dashboard");
  return user;
}

export async function requireRole(roles: Role[]): Promise<User> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/");
  return user;
}

export async function requirePermission(permission: Permission): Promise<User> {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/");
  return user;
}

export async function requireAdmin(): Promise<User> {
  return requireRole(ADMIN_ROLES);
}

// ---------- Login ----------

export async function findUserForLogin(identifier: string) {
  const id = identifier.trim().toLowerCase();
  if (!id) return null;
  return safeDb(() =>
    prisma.user.findFirst({
      where: {
        OR: [{ username: id }, { email: id }, { phone: id }],
      },
    }),
  );
}
