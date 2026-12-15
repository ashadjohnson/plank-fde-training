import { z } from "zod";

import { statuses, teams, type WorkRequest } from "@/lib/requests";

/**
 * The `/requests` query string. A value that is not on the list, a repeated
 * key or an unknown key is dropped, so a bad link shows the full list instead
 * of an error.
 */
export const requestFilters = z.object({
  team: z.enum(teams).optional().catch(undefined),
  status: z.enum(statuses).optional().catch(undefined),
});

export type RequestFilters = z.infer<typeof requestFilters>;

type SearchParams = Record<string, string | string[] | undefined>;

/** Reads the filters from a page's search params. Never throws. */
export function parseFilters(params: SearchParams): RequestFilters {
  return requestFilters.parse(params);
}

/** Keeps the requests that match every filter that is set. */
export function filterRequests(
  requests: WorkRequest[],
  filters: RequestFilters,
): WorkRequest[] {
  return requests.filter(
    (r) =>
      (!filters.team || r.team === filters.team) &&
      (!filters.status || r.status === filters.status),
  );
}

/** The address of the list with these filters, team first. */
export function filterHref(filters: RequestFilters): string {
  const query = new URLSearchParams();
  if (filters.team) query.set("team", filters.team);
  if (filters.status) query.set("status", filters.status);
  const qs = query.toString();
  return qs ? `/requests?${qs}` : "/requests";
}
