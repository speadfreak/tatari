import { spawnSync } from "node:child_process";

/**
 * Build-time migration gate.
 *
 * `npm run build` runs `prisma migrate deploy` so every deploy applies
 * pending migrations (a forgotten migration once silently broke production
 * auth). But CI builds run WITHOUT a database (DATABASE_URL empty by
 * design there), so this wrapper skips the migration step honestly when
 * there is nothing to migrate against — while still failing loudly when a
 * real database is configured and migrations cannot be applied.
 */

const url = (process.env.DATABASE_URL ?? "").trim();

if (!url) {
  console.log(
    "[build] DATABASE_URL not set — skipping prisma migrate deploy (CI build without a database).",
  );
  process.exit(0);
}

if (!/^postgres/i.test(url)) {
  console.log(
    "[build] DATABASE_URL is not a Postgres URL — skipping prisma migrate deploy.",
  );
  process.exit(0);
}

console.log("[build] DATABASE_URL present — applying pending migrations…");
const res = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(res.status ?? 1);
