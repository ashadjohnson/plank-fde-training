import { describe, expect, test } from "vitest";

import {
  filterHref,
  filterRequests,
  parseFilters,
} from "@/lib/request-filters";
import type { WorkRequest } from "@/lib/requests";

const request = (over: Partial<WorkRequest>): WorkRequest => ({
  id: "1",
  title: "Laptop refresh",
  details: "",
  team: "operations",
  priority: "medium",
  status: "open",
  createdAt: "2026-12-14T10:00:00.000Z",
  ...over,
});

describe("parseFilters", () => {
  test("reads a known team and status", () => {
    expect(parseFilters({ team: "finance", status: "done" })).toEqual({
      team: "finance",
      status: "done",
    });
  });

  test("returns no filters for an empty query", () => {
    expect(parseFilters({})).toEqual({});
  });

  test("ignores unknown values and keeps the valid one", () => {
    expect(parseFilters({ team: "legal", status: "in_progress" })).toEqual({
      status: "in_progress",
    });
    expect(parseFilters({ team: "support", status: "closed" })).toEqual({
      team: "support",
    });
  });

  test("ignores repeated keys and unknown keys", () => {
    expect(parseFilters({ team: ["finance", "support"], page: "2" })).toEqual(
      {},
    );
  });
});

describe("filterRequests", () => {
  const all = [
    request({ id: "a", team: "finance", status: "open" }),
    request({ id: "b", team: "finance", status: "done" }),
    request({ id: "c", team: "support", status: "open" }),
  ];
  const ids = (rs: WorkRequest[]) => rs.map((r) => r.id);

  test("returns everything with no filters, in the same order", () => {
    expect(ids(filterRequests(all, {}))).toEqual(["a", "b", "c"]);
  });

  test("filters by team, by status, or both", () => {
    expect(ids(filterRequests(all, { team: "finance" }))).toEqual(["a", "b"]);
    expect(ids(filterRequests(all, { status: "open" }))).toEqual(["a", "c"]);
    expect(
      ids(filterRequests(all, { team: "finance", status: "open" })),
    ).toEqual(["a"]);
  });
});

describe("filterHref", () => {
  test("builds the address for each combination", () => {
    expect(filterHref({})).toBe("/requests");
    expect(filterHref({ team: "support" })).toBe("/requests?team=support");
    expect(filterHref({ status: "in_progress" })).toBe(
      "/requests?status=in_progress",
    );
    expect(filterHref({ status: "done", team: "finance" })).toBe(
      "/requests?team=finance&status=done",
    );
  });
});
