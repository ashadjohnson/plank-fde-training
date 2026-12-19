export const config = {
  environment: process.env.VERCEL_ENV ?? "development",
  commit: (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7),
  posthog: {
    // Optional. With no key, track() sends nothing.
    key: process.env.POSTHOG_KEY || undefined,
    host: process.env.POSTHOG_HOST || "https://us.i.posthog.com",
  },
};
