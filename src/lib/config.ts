export const config = {
  environment: process.env.VERCEL_ENV ?? "development",
  commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7),
  /**
   * Optional. A `postgres://` or `postgresql://` URL connects to that server;
   * anything else is a PGlite data directory, and unset means in-memory PGlite.
   */
  databaseUrl: process.env.DATABASE_URL?.trim() || undefined,
};
