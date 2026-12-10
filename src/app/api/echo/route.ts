import type { z } from "zod";

import { echoMessageRequest, type EchoMessageResponse } from "./types";

function badRequest(error: z.ZodError) {
  return Response.json(
    { error: "Invalid request", issues: error.issues },
    { status: 400 },
  );
}

export async function POST(request: Request) {
  const json: unknown = await request.json().catch(() => undefined);
  const parsed = echoMessageRequest.safeParse(json);
  if (!parsed.success) return badRequest(parsed.error);

  const body: EchoMessageResponse = { message: parsed.data.message };
  return Response.json(body);
}
