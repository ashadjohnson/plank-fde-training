import { z } from "zod";

export const teams = ["operations", "finance", "support"] as const;
export const priorities = ["low", "medium", "high"] as const;
export const statuses = ["open", "in_progress", "done"] as const;

export type Team = (typeof teams)[number];
export type Priority = (typeof priorities)[number];
export type Status = (typeof statuses)[number];

export const requestInput = z.object({
  title: z.string().trim().min(1).max(200),
  details: z.string().trim().max(2000).default(""),
  team: z.enum(teams),
  priority: z.enum(priorities).default("medium"),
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
