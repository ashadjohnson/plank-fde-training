import { beforeEach, describe, expect, test, vi } from "vitest";

import { GET, POST } from "./route";
import {
  createRequestResponse,
  errorResponse,
  listRequestsResponse,
} from "./types";

// connection() needs a Next.js request scope; outside one, let it resolve.
vi.mock("next/server", () => ({ connection: async () => {} }));

const url = "http://localhost/api/requests";

function post(body: unknown) {
  return POST(
    new Request(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  delete (globalThis as Record<string, unknown>).__workbotRequests;
});

describe("/api/requests", () => {
  test("GET returns an empty list at first", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(listRequestsResponse.parse(await res.json())).toEqual({
      requests: [],
    });
  });

  test("POST creates a request with defaults and answers 201", async () => {
    const res = await post({ title: " Refund 4411 ", team: "finance" });
    expect(res.status).toBe(201);
    const { request } = createRequestResponse.parse(await res.json());
    expect(request).toMatchObject({
      title: "Refund 4411",
      details: "",
      team: "finance",
      priority: "medium",
      status: "open",
    });
  });

  test("GET lists created requests, newest first", async () => {
    await post({ title: "first", team: "support" });
    await post({ title: "second", team: "support" });
    const res = await GET();
    const { requests } = listRequestsResponse.parse(await res.json());
    expect(requests.map((r) => r.title)).toEqual(["second", "first"]);
  });

  test.each([
    ["an invalid field", { title: "", team: "legal" }, ["title", "team"]],
    ["a body that isn't JSON", "not json", [""]],
  ])("POST rejects %s with 400 and the issues", async (_name, body, paths) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    const { issues } = errorResponse.parse(await res.json());
    expect(issues.map((i) => i.path.join("."))).toEqual(paths);
    const list = listRequestsResponse.parse(await (await GET()).json());
    expect(list.requests).toEqual([]);
  });
});
