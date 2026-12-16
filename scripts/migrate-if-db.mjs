import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Build-time migration gate.
 *
 * `npm run build` runs `prisma migrate deploy` so every deploy applies
 * pending migrations (a forgotten migration once silently broke production
 * auth). But CI builds run WITHOUT a database (DATABASE_URL empty by
 * design there), so this wrapper skips the migration step honestly when
 * there is nothing to migrate against — while still failing loudly when a
 * real database is configured and migrations cannot be applied.
 *
 * Self-healing (P3009): when a migration fails mid-apply, Postgres rolls
 * the transaction back cleanly (no partial DDL) but Prisma leaves a FAILED
 * record in `_prisma_migrations`, and every later deploy refuses to apply
 * new migrations while that record exists. Once the migration is fixed in
 * the repo (or renamed), the remediation Prisma documents is
 * `migrate resolve --rolled-back <name>` followed by a re-apply. The gate
 * detects P3009 via `migrate status`, resolves the failed records, and
 * retries deploy ONCE. Everything is logged loudly so the fix is always
 * visible in build logs.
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

function run(args) {
  return spawnSync("npx", args, {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    shell: process.platform === "win32",
  });
}

function resolveFailedRecords(context) {
  const status = run(["prisma", "migrate", "status"]);
  const out = `${status.stdout ?? ""}\n${status.stderr ?? ""}`;
  console.log(`[build] migrate status (${context}):`);
  console.log(out.trim());

  // Failed records look like:  "The `<name>` migration started at ... failed"
  // or appear under a failed section / "not found locally" list.
  const tokens = [...out.matchAll(/\d{14}_\w+/g)].map((m) => m[0]);
  const failedNames = [
    ...new Set(
      tokens.filter((name) => {
        // Only resolve records that no longer match a healthy local folder
        // (renamed/removed) or are explicitly reported as failed.
        const hasFolder = existsSync(path.join("prisma", "migrations", name));
        const explicitlyFailed = new RegExp(
          `\`${name}\`[^\\n]*failed`,
        ).test(out);
        return !hasFolder || explicitlyFailed;
      }),
    ),
  ];

  if (failedNames.length === 0) {
    console.log("[build] No resolvable failed-migration records found.");
    return false;
  }

  let resolved = false;
  for (const name of failedNames) {
    console.log(`[build] Attempting: prisma migrate resolve --rolled-back ${name}`);
    const res = run(["prisma", "migrate", "resolve", "--rolled-back", name]);
    const resOut = `${res.stdout ?? ""}\n${res.stderr ?? ""}`;
    console.log(resOut.trim());
    if (res.status === 0) {
      resolved = true;
    } else {
      // Non-fatal for records that were never marked failed — Prisma tells us so.
      if (/not marked as failed|P3018|not found/i.test(resOut)) {
        console.log(`[build] ${name} is not a failed record — skipping.`);
      } else {
        console.log(`[build] resolve failed for ${name} — aborting.`);
        process.exit(res.status ?? 1);
      }
    }
  }
  return resolved;
}

// First pass: detect an existing failed record BEFORE deploying, otherwise
// deploy would refuse with P3009.
const preStatus = run(["prisma", "migrate", "status"]);
const preOut = `${preStatus.stdout ?? ""}\n${preStatus.stderr ?? ""}`;
if (/P3009|failed migration|migration started[^\n]*failed|not found locally/i.test(preOut)) {
  console.log("[build] Failed migration record detected before deploy — resolving…");
  resolveFailedRecords("pre-deploy");
}

console.log("[build] Applying pending migrations…");
const first = run(["prisma", "migrate", "deploy"]);
const firstOut = `${first.stdout ?? ""}\n${first.stderr ?? ""}`;
console.log(firstOut.trim());

if (first.status === 0) {
  console.log("[build] Migrations applied.");
  process.exit(0);
}

if (/P3009|failed/i.test(firstOut)) {
  console.log("[build] Deploy reported failed-migration records (P3009) — resolving and retrying once…");
  const resolved = resolveFailedRecords("post-deploy");
  if (!resolved) {
    console.log("[build] Nothing could be resolved — failing loudly.");
    process.exit(first.status ?? 1);
  }
  console.log("[build] Retrying migration deploy…");
  const second = run(["prisma", "migrate", "deploy"]);
  console.log(`${second.stdout ?? ""}\n${second.stderr ?? ""}`.trim());
  process.exit(second.status ?? 1);
}

console.log("[build] Migration deploy failed for a non-P3009 reason — failing loudly.");
process.exit(first.status ?? 1);
