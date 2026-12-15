import { beforeEach, describe, expect, test, vi } from "vitest";

import {
  countByStatus,
  createRequest,
  getRequest,
  listRequests,
  priorities,
  requestInput,
  teams,
  updateRequestStatus,
} from "./requests";

beforeEach(() => {
  delete (globalThis as Record<string, unknown>).__workbotRequests;
});

describe("requestInput", () => {
  test("accepts every listed team and priority", () => {
    for (const team of teams) {
      for (const priority of priorities) {
        expect(
          requestInput.safeParse({ title: "t", team, priority }).success,
        ).toBe(true);
      }
    }
  });
});

describe("createRequest", () => {
  test("trims the title and the details", () => {
    const r = createRequest({
      title: "  Laptop refresh  ",
      details: "\n  Needs a new one.  \n",
      team: "operations",
    });
    expect(r.title).toBe("Laptop refresh");
    expect(r.details).toBe("Needs a new one.");
  });

  test("defaults details to an empty string and priority to medium", () => {
    const r = createRequest({ title: "Refund", team: "finance" });
    expect(r.details).toBe("");
    expect(r.priority).toBe("medium");
  });

  test("keeps the priority when one is given", () => {
    expect(
      createRequest({ title: "Outage", team: "support", priority: "high" })
        .priority,
    ).toBe("high");
  });

  test("starts every request as open", () => {
    expect(createRequest({ title: "New", team: "support" }).status).toBe(
      "open",
    );
  });

  test("gives each request a distinct id and a createdAt timestamp", () => {
    const a = createRequest({ title: "A", team: "support" });
    const b = createRequest({ title: "B", team: "support" });
    expect(a.id).not.toBe(b.id);
    expect(Number.isNaN(Date.parse(a.createdAt))).toBe(false);
  });

  test.each([
    ["an empty title", { title: "", team: "finance" }],
    ["a whitespace-only title", { title: "   ", team: "finance" }],
    [
      "a title over 200 characters",
      { title: "a".repeat(201), team: "finance" },
    ],
    [
      "details over 2000 characters",
      { title: "t", details: "a".repeat(2001), team: "finance" },
    ],
    ["a missing team", { title: "t" }],
    ["an unknown team", { title: "t", team: "legal" }],
    [
      "an unknown priority",
      { title: "t", team: "finance", priority: "urgent" },
    ],
  ])("rejects %s and stores nothing", (_name, input) => {
    expect(() => createRequest(input as never)).toThrow();
    expect(listRequests()).toEqual([]);
  });
});

describe("listRequests", () => {
  test("returns an empty list before anything is created", () => {
    expect(listRequests()).toEqual([]);
  });

  test("returns the newest request first", () => {
    createRequest({ title: "first", team: "finance" });
    createRequest({ title: "second", team: "finance" });
    expect(listRequests().map((r) => r.title)).toEqual(["second", "first"]);
  });

  test("returns a copy, so changing it leaves the stored list alone", () => {
    createRequest({ title: "kept", team: "finance" });
    listRequests().pop();
    expect(listRequests()).toHaveLength(1);
  });

  test("returns copies of each request, so editing one leaves the store alone", () => {
    const created = createRequest({ title: "original", team: "finance" });
    created.title = "changed";
    listRequests()[0].status = "done";
    expect(listRequests()[0]).toMatchObject({
      title: "original",
      status: "open",
    });
  });

  test("shares the list across separate module instances through globalThis", async () => {
    createRequest({ title: "shared", team: "support" });
    vi.resetModules();
    const fresh = await import("./requests");
    expect(fresh.listRequests().map((r) => r.title)).toEqual(["shared"]);
  });
});

describe("countByStatus", () => {
  test("returns zero for every status before anything is created", () => {
    expect(countByStatus()).toEqual({ open: 0, in_progress: 0, done: 0 });
  });

  test("counts each stored request under its status", () => {
    createRequest({ title: "a", team: "support" });
    createRequest({ title: "b", team: "finance" });
    expect(countByStatus()).toEqual({ open: 2, in_progress: 0, done: 0 });
  });
});

describe("getRequest", () => {
  test("returns a copy of the request with that id", () => {
    const created = createRequest({ title: "find me", team: "support" });
    const found = getRequest(created.id);
    expect(found).toEqual(created);
    found!.title = "changed";
    expect(getRequest(created.id)?.title).toBe("find me");
  });

  test("returns undefined for an unknown id", () => {
    expect(getRequest("missing")).toBeUndefined();
  });
});

describe("updateRequestStatus", () => {
  test("changes the stored status and returns a copy of the request", () => {
    const created = createRequest({ title: "move me", team: "support" });
    const updated = updateRequestStatus(created.id, "in_progress");
    expect(updated).toEqual({ ...created, status: "in_progress" });
    expect(getRequest(created.id)?.status).toBe("in_progress");
  });

  test("allows any status to follow any other, including back to open", () => {
    const { id } = createRequest({ title: "reopen", team: "finance" });
    updateRequestStatus(id, "done");
    updateRequestStatus(id, "open");
    expect(getRequest(id)?.status).toBe("open");
  });

  test("leaves other requests alone", () => {
    const a = createRequest({ title: "a", team: "support" });
    const b = createRequest({ title: "b", team: "support" });
    updateRequestStatus(a.id, "done");
    expect(getRequest(b.id)?.status).toBe("open");
  });

  test("returns undefined for an unknown id", () => {
    expect(updateRequestStatus("missing", "done")).toBeUndefined();
  });

  test("rejects an unknown status and keeps the old one", () => {
    const { id } = createRequest({ title: "t", team: "support" });
    expect(() => updateRequestStatus(id, "closed" as never)).toThrow();
    expect(getRequest(id)?.status).toBe("open");
  });

  test("returns a copy, so editing it leaves the store alone", () => {
    const { id } = createRequest({ title: "t", team: "support" });
    const updated = updateRequestStatus(id, "done");
    if (updated) updated.status = "open";
    expect(getRequest(id)?.status).toBe("done");
  });
});
