/**
 * Local development database runner — starts an embedded PostgreSQL
 * (binaries from npm, no root needed) on 127.0.0.1:5433.
 * Development only; production uses a managed Postgres (see DEPLOYMENT.md).
 */
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import { join } from "node:path";

const DATA_DIR = join(process.cwd(), ".pgdata");
const PORT = 5433;

async function main() {
  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: "tatari",
    password: "tatari",
    port: PORT,
    persistent: true,
    onLog: () => {},
    onError: (m) => console.error("[pg]", m),
  });

  if (!existsSync(DATA_DIR)) {
    console.log("initialising postgres data dir…");
    await pg.initialise();
  }
  try {
    await pg.start();
    console.log(`postgres ready on 127.0.0.1:${PORT}`);
  } catch (e) {
    if (String(e).includes("already in use") || String(e).includes("EADDRINUSE")) {
      console.log("postgres already running");
      process.exit(0);
    }
    throw e;
  }
  await pg.createDatabase("tatari", { ifNotExists: true }).catch(() => undefined);
  console.log('database "tatari" ready');
  // keep the process alive to hold postgres open
  setInterval(() => {}, 1 << 30);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
