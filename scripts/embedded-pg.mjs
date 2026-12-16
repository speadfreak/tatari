/**
 * Spins up an embedded Postgres so `prisma migrate dev` can produce a real
 * migration (never `db push`). Used only for local migration generation.
 */
import EmbeddedPostgres from "embedded-postgres";

const port = Number(process.env.PG_PORT ?? 5433);
const pg = new EmbeddedPostgres({
  databaseDir: process.env.PGDATA_DIR ?? "/home/z/my-project/db/pgdata",
  user: "postgres",
  password: "postgres",
  port,
  persistent: false,
  autoRehydrateSymlinks: true,
});

try {
  await pg.initialise();
  await pg.start();
  try {
    await pg.createDatabase("tatari");
  } catch (e) {
    if (!String(e).includes("already exists")) throw e;
  }
  console.log(`EMBEDDED_PG_READY port=${port}`);
  // Keep alive until killed
  setInterval(() => {}, 1 << 30);
} catch (e) {
  console.error("EMBEDDED_PG_FAIL", e);
  process.exit(1);
}
