import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export const isDbConfigured = () => Boolean(process.env.DATABASE_URL);

/**
 * Runs a database query safely. Returns null when the database is not
 * configured or unreachable — callers must render an honest setup/empty
 * state, never fake data. This keeps the app deployable on Vercel before
 * a Postgres database is connected.
 */
export async function safeDb<T>(fn: (db: PrismaClient) => Promise<T>): Promise<T | null> {
  if (!isDbConfigured()) return null;
  try {
    return await fn(prisma);
  } catch (error) {
    console.error("[tatari:db]", error instanceof Error ? error.message : error);
    return null;
  }
}

export function dbUnavailableMessage() {
  return "Database not connected yet. Add a DATABASE_URL (free Neon/Supabase Postgres works) and run `npx prisma db push && npm run db:seed` to enable live data.";
}
