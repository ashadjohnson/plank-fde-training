import { after } from "next/server";

import { config } from "@/lib/config";
import { isVisitorId } from "@/lib/visitor";

/**
 * Extra facts about an event, such as `{ team: "finance", step: 2 }`.
 * Never put personal data here: no names, emails or request text.
 */
export type TrackProperties = Record<string, string | number | boolean>;

/** Gives up on PostHog after this long, so a slow host can't hold the function open. */
const timeoutMs = 3000;

/**
 * Records a funnel event in PostHog after the response is sent, so it never
 * delays the page. Does nothing when no PostHog key is configured or when the
 * visitor id isn't one the proxy issued.
 */
export function track(
  event: string,
  visitorId: string | undefined,
  properties: TrackProperties = {},
): void {
  const { key, host } = config.posthog;
  if (!key || !isVisitorId(visitorId)) return;

  after(async () => {
    try {
      const response = await fetch(new URL("/i/v0/e/", host), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: key,
          event,
          distinct_id: visitorId,
          properties: {
            ...properties,
            // Anonymous event: PostHog keeps no person profile for the visitor.
            $process_person_profile: false,
          },
          timestamp: new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) {
        console.error(`track: PostHog answered ${response.status}`);
      }
    } catch (error) {
      console.error("track: could not reach PostHog", error);
    }
  });
}
