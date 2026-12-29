export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { productionProblems, refuseToStart, secretProblems } =
      await import("@/lib/startup-checks");
    const problems = secretProblems(process.env);
    if (process.env.NODE_ENV === "production") {
      if (!process.env.DATABASE_URL) {
        problems.push(
          "DATABASE_URL is not set, point it at persistent storage, e.g. file:/data/heycapy.db"
        );
      }
      problems.push(...productionProblems(process.env));
    }
    const { isHosted } = await import("@/lib/credits");
    const { missingTierKeys } = await import("@/lib/ai/tiers");
    const missing = isHosted() ? missingTierKeys() : [];
    if (missing.length > 0) {
      problems.push(
        `HOSTED is true but ${missing.join(", ")} is not set, which the models in src/lib/ai/tiers.ts need`
      );
    }
    if (problems.length > 0) refuseToStart(problems);

    const { reviewLoginProblem } = await import("@/lib/auth/review-login");
    const reviewProblem = reviewLoginProblem();
    if (reviewProblem) {
      process.stderr.write(`[heycapy] the store reviewers' login is off: ${reviewProblem}\n`);
    }

    const { findMigrationsFolder } = await import("@/lib/db/migrations-folder");
    const migrationsFolder = findMigrationsFolder();
    if (migrationsFolder) {
      const { db } = await import("@/lib/db");
      const { databaseAheadOfCode } = await import("@/lib/db/migration-check");
      const ahead = databaseAheadOfCode(db, migrationsFolder);
      if (ahead) refuseToStart([ahead], "the database is newer than this version");
      const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
      migrate(db, { migrationsFolder });
      const { backfillUsernames } = await import("@/lib/account/username");
      await backfillUsernames();
      // Built-in templates live in code, a deploy brings their changes without waiting for a sign-up
      const { seed } = await import("@/lib/db/seed");
      await seed(0);
    }
    const { startScheduler } = await import("@/lib/scheduler");
    startScheduler();
  }
}
