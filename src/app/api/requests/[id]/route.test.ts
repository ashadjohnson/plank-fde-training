import { beforeEach, describe, expect, test } from "vitest";

import { createRequest, getRequest } from "@/lib/requests";

import {
  errorResponse,
  notFoundResponse,
  updateStatusResponse,
} from "../types";
import { PATCH } from "./route";

function patch(id: string, body: unknown) {
  return PATCH(
    new Request(`http://localhost/api/requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  );
}

beforeEach(() => {
  delete (globalThis as Record<string, unknown>).__workbotRequests;
});

describe("PATCH /api/requests/<id>", () => {
  test("changes the status and returns the request", async () => {
    const created = createRequest({ title: "t", team: "support" });
    const res = await patch(created.id, { status: "in_progress" });
    expect(res.status).toBe(200);
    const { request } = updateStatusResponse.parse(await res.json());
    expect(request).toEqual({ ...created, status: "in_progress" });
    expect(getRequest(created.id)?.status).toBe("in_progress");
  });

  test("answers 404 for an unknown id", async () => {
    const res = await patch(crypto.randomUUID(), { status: "done" });
    expect(res.status).toBe(404);
    notFoundResponse.parse(await res.json());
  });

  test.each([
    ["an unknown status", { status: "closed" }, ["status"]],
    ["a missing status", {}, ["status"]],
    ["a body that isn't JSON", "not json", [""]],
  ])("rejects %s with 400 and the issues", async (_name, body, paths) => {
    const { id } = createRequest({ title: "t", team: "support" });
    const res = await patch(id, body);
    expect(res.status).toBe(400);
    const { issues } = errorResponse.parse(await res.json());
    expect(issues.map((i) => i.path.join("."))).toEqual(paths);
    expect(getRequest(id)?.status).toBe("open");
  });
});
