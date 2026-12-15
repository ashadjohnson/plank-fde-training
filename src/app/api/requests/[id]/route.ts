import { updateRequestStatus } from "@/lib/requests";

import { updateStatusBody, type UpdateStatusResponse } from "../types";

export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/requests/[id]">,
) {
  const { id } = await ctx.params;
  const json: unknown = await request.json().catch(() => undefined);
  const parsed = updateStatusBody.safeParse(json);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid request", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const updated = updateRequestStatus(id, parsed.data.status);
  if (!updated) return Response.json({ error: "Not found" }, { status: 404 });

  const body: UpdateStatusResponse = { request: updated };
  return Response.json(body);
}
