import { z } from "zod";

import { priorities, requestInput, statuses, teams } from "@/lib/requests";

/** POST body: the same schema the intake form uses. */
export const createRequestBody = requestInput;

export const workRequestSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  details: z.string(),
  team: z.enum(teams),
  priority: z.enum(priorities),
  status: z.enum(statuses),
  createdAt: z.iso.datetime(),
});

export const listRequestsResponse = z.object({
  requests: z.array(workRequestSchema),
});
export type ListRequestsResponse = z.infer<typeof listRequestsResponse>;

export const createRequestResponse = z.object({
  request: workRequestSchema,
});
export type CreateRequestResponse = z.infer<typeof createRequestResponse>;

export const errorResponse = z.object({
  error: z.string(),
  issues: z.array(
    z
      .object({
        path: z.array(z.union([z.string(), z.number()])),
        message: z.string(),
      })
      .loose(),
  ),
});
