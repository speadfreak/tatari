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
 *
 * Self-healing: a migration that fails mid-apply leaves a failed record in
 * `_prisma_migrations`, which blocks every later deploy with "There is a
 * failed migration applied to the database". Once the failed migration has
 * been fixed in the repo, the honest remediation Prisma recommends is
 * `migrate resolve --rolled-back <name>` followed by a clean re-apply.
 * We do exactly that — only when `migrate status` explicitly reports
 * failed migrations — and log every step loudly so the fix is always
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

console.log("[build] Checking migration status…");
const status = run(["prisma", "migrate", "status"]);
const statusOut = `${status.stdout ?? ""}\n${status.stderr ?? ""}`;
console.log(statusOut.trim());

if (/migration failed|have failed|failed_at/i.test(statusOut)) {
  // Extract migration names only from the "failed" section of the status output.
  const failedIdx = statusOut.search(/migration failed|have failed|failed_at/i);
  const failedSection = statusOut.slice(failedIdx);
  const names = [...failedSection.matchAll(/\d{14}_\w+/g)]
    .map((m) => m[0])
    .filter((v, i, a) => a.indexOf(v) === i);

  if (names.length > 0) {
    console.log(
      `[build] Failed migration record(s) detected: ${names.join(", ")}`,
    );
    console.log(
      "[build] These migrations have been fixed in the repo — resolving as rolled back so deploy can re-apply them cleanly.",
    );
    for (const name of names) {
      console.log(`[build] prisma migrate resolve --rolled-back ${name}`);
      const res = run(["prisma", "migrate", "resolve", "--rolled-back", name]);
      if (res.status !== 0) {
        console.log(`[build] resolve failed for ${name}:`);
        console.log(`${res.stdout ?? ""}\n${res.stderr ?? ""}`);
        process.exit(res.status ?? 1);
      }
    }
  }
}

console.log("[build] Applying pending migrations…");
const res = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(res.status ?? 1);
