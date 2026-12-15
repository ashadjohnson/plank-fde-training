import { connection } from "next/server";
import type { z } from "zod";

import { createRequest, listRequests } from "@/lib/requests";

import {
  createRequestBody,
  type CreateRequestResponse,
  type ListRequestsResponse,
} from "./types";

function badRequest(error: z.ZodError) {
  return Response.json(
    { error: "Invalid request", issues: error.issues },
    { status: 400 },
  );
}

export async function GET() {
  // The list lives in memory, so read it per request rather than at build time.
  await connection();
  const body: ListRequestsResponse = { requests: listRequests() };
  return Response.json(body);
}

export async function POST(request: Request) {
  const json: unknown = await request.json().catch(() => undefined);
  const parsed = createRequestBody.safeParse(json);
  if (!parsed.success) return badRequest(parsed.error);

  const body: CreateRequestResponse = { request: createRequest(parsed.data) };
  return Response.json(body, { status: 201 });
}
