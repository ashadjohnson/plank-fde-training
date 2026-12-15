import { z } from "zod";

export const teams = ["operations", "finance", "support"] as const;
export const priorities = ["low", "medium", "high"] as const;
export const statuses = ["open", "in_progress", "done"] as const;

export type Team = (typeof teams)[number];
export type Priority = (typeof priorities)[number];
export type Status = (typeof statuses)[number];

export const requestInput = z.object({
  title: z
    .string({ error: "Enter a title." })
    .trim()
    .min(1, "Enter a title.")
    .max(200, "Keep the title to 200 characters or fewer."),
  details: z
    .string()
    .trim()
    .max(2000, "Keep the details to 2000 characters or fewer.")
    .default(""),
  team: z.enum(teams, { error: "Pick a team from the list." }),
  priority: z
    .enum(priorities, { error: "Pick a priority from the list." })
    .default("medium"),
});

/** A status sent by a form or an API client. */
export const statusInput = z.enum(statuses, {
  error: "Pick a status from the list.",
});

/** What callers pass in: details and priority may be left out. */
export type RequestInput = z.input<typeof requestInput>;
/** The validated shape: every field is present. */
export type RequestFields = z.infer<typeof requestInput>;

export type WorkRequest = RequestFields & {
  id: string;
  status: Status;
  createdAt: string;
};

// The list lives on globalThis so that dev-server hot reloads and separate
// module instances read and write the same array.
const STORE_KEY = "__workbotRequests";
type GlobalWithStore = typeof globalThis & { [STORE_KEY]?: WorkRequest[] };

function store(): WorkRequest[] {
  const g = globalThis as GlobalWithStore;
  return (g[STORE_KEY] ??= []);
}

/** Validates the input and adds it to the list. Throws a ZodError if it is invalid. */
export function createRequest(input: RequestInput): WorkRequest {
  const fields = requestInput.parse(input);
  const request: WorkRequest = {
    ...fields,
    id: crypto.randomUUID(),
    status: "open",
    createdAt: new Date().toISOString(),
  };
  store().push(request);
  return { ...request };
}

/** Returns copies of the stored requests, newest first. */
export function listRequests(): WorkRequest[] {
  return store()
    .map((r) => ({ ...r }))
    .reverse();
}

/** Returns a copy of the request with this id, or undefined. */
export function getRequest(id: string): WorkRequest | undefined {
  const found = store().find((r) => r.id === id);
  return found && { ...found };
}

/** How many requests are in each status, with every status present. */
export function countByStatus(): Record<Status, number> {
  const counts = Object.fromEntries(statuses.map((s) => [s, 0])) as Record<
    Status,
    number
  >;
  for (const r of store()) counts[r.status] += 1;
  return counts;
}

/**
 * Sets the status of the request with this id and returns a copy of it, or
 * undefined when there is no such request. Throws a ZodError for an unknown
 * status.
 */
export function updateRequestStatus(
  id: string,
  status: Status,
): WorkRequest | undefined {
  const next = statusInput.parse(status);
  const found = store().find((r) => r.id === id);
  if (!found) return undefined;
  found.status = next;
  return { ...found };
}
