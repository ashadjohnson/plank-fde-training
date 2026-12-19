import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const { scheduled, posthog } = vi.hoisted(() => ({
  scheduled: [] as Array<() => Promise<void> | void>,
  posthog: {
    key: "phc_test" as string | undefined,
    host: "https://posthog.test",
  },
}));

vi.mock("next/server", () => ({
  after: (callback: () => Promise<void> | void) => {
    scheduled.push(callback);
  },
}));

vi.mock("@/lib/config", () => ({ config: { posthog } }));

import { track } from "./track";

const visitorId = "0b6c7f6e-3b0a-4c39-9f3e-6a4a2b9f1c2d";
const fakeFetch = vi.fn<typeof fetch>();

async function runScheduled() {
  for (const callback of scheduled.splice(0)) await callback();
}

beforeEach(() => {
  posthog.key = "phc_test";
  fakeFetch.mockReset();
  fakeFetch.mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", fakeFetch);
});

afterEach(() => {
  scheduled.length = 0;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("track", () => {
  test("posts the event to PostHog only after the response", async () => {
    track("intake_started", visitorId, { team: "finance", step: 1 });
    expect(fakeFetch).not.toHaveBeenCalled();

    await runScheduled();

    expect(fakeFetch).toHaveBeenCalledOnce();
    const [url, init] = fakeFetch.mock.calls[0];
    expect(String(url)).toBe("https://posthog.test/i/v0/e/");
    expect(init?.method).toBe("POST");
    const body = JSON.parse(String(init?.body));
    expect(Object.keys(body).sort()).toEqual([
      "api_key",
      "distinct_id",
      "event",
      "properties",
      "timestamp",
    ]);
    expect(body).toMatchObject({
      api_key: "phc_test",
      event: "intake_started",
      distinct_id: visitorId,
      properties: {
        team: "finance",
        step: 1,
        $process_person_profile: false,
      },
    });
  });

  test("does nothing without a PostHog key", async () => {
    posthog.key = undefined;
    track("intake_started", visitorId);
    await runScheduled();
    expect(scheduled).toHaveLength(0);
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  test("does nothing without a valid visitor id", async () => {
    track("intake_started", undefined);
    track("intake_started", "someone@example.com");
    await runScheduled();
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  test("swallows network errors and bad responses", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fakeFetch.mockRejectedValueOnce(new Error("offline"));
    fakeFetch.mockResolvedValueOnce(new Response(null, { status: 500 }));

    track("intake_started", visitorId);
    track("intake_submitted", visitorId);
    await expect(runScheduled()).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledTimes(2);
  });
});
