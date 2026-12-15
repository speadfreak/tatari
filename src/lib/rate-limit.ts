/**
 * Simple in-memory sliding-window rate limiter.
 * Scope: per server instance (documented limitation — multi-instance
 * deployments should move to a shared store; see docs/DECISIONS.md).
 * Stricter limits on auth, AI and lead endpoints.
 */

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

function cleanup(now: number) {
  if (buckets.size < 5000) return;
  for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { ok: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  cleanup(now);
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfterSec: 0 };
  }
  if (b.count >= limit) {
    return { ok: false, remaining: 0, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) };
  }
  b.count += 1;
  return { ok: true, remaining: limit - b.count, retryAfterSec: 0 };
}

/** Extract a best-effort client IP from proxy headers. */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

/* ------------------------------------------------------------------ */
/* Shared-store limiter — works across serverless instances (Postgres). */
/* Used for auth, AI and other sensitive endpoints. Falls back to the   */
/* in-memory limiter when the DB is not configured or errors (honest    */
/* degradation, documented in docs/AUDIT_REPORT.md).                    */
/* ------------------------------------------------------------------ */

import { prisma, safeDb, isDbConfigured } from "./db";

export async function dbRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<{ ok: boolean; remaining: number; retryAfterSec: number }> {
  if (!isDbConfigured()) return rateLimit(key, limit, windowMs);
  try {
    const now = Date.now();
    const windowStart = new Date(Math.floor(now / windowMs) * windowMs);
    const row = await prisma.rateLimitWindow.upsert({
      where: { key_windowStart: { key, windowStart } },
      create: { key, windowStart, count: 1 },
      update: { count: { increment: 1 } },
    });
    // Opportunistic cleanup of stale windows (~2% of first hits).
    if (row.count === 1 && Math.random() < 0.02) {
      await safeDb(() =>
        prisma.rateLimitWindow.deleteMany({ where: { windowStart: { lt: new Date(now - 2 * windowMs) } } }),
      );
    }
    if (row.count > limit) {
      return { ok: false, remaining: 0, retryAfterSec: Math.ceil((windowStart.getTime() + windowMs - now) / 1000) };
    }
    return { ok: true, remaining: Math.max(0, limit - row.count), retryAfterSec: 0 };
  } catch {
    return rateLimit(key, limit, windowMs);
  }
}
