/**
 * Applies pending migrations during a deploy, only where MIGRATE_ON_BUILD=1 is set (Hostinger).
 * Anywhere else `pnpm build` must not migrate: a local `.env` points at the live database.
 * Hostinger offers no custom build command, so this runs inside `build`.
 */
import { spawnSync } from "node:child_process";

if (process.env.MIGRATE_ON_BUILD !== "1") {
  console.log("Migrations skipped (MIGRATE_ON_BUILD is not 1).");
} else {
  console.log("Applying database migrations…");
  // Neon's pooler can keep Prisma's advisory lock stuck (P1002); only one deploy runs at a time.
  const { status } = spawnSync("prisma", ["migrate", "deploy"], {
    stdio: "inherit",
    env: { ...process.env, PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK: "1" },
  });
  // Stop the deploy on failure, so new code never goes live on an old schema.
  if (status !== 0) process.exit(status ?? 1);
}
