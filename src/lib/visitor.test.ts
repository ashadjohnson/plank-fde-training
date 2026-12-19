import { describe, expect, test } from "vitest";

import { isVisitorId, newVisitorId } from "./visitor";

describe("visitor ids", () => {
  test("new ids are valid and differ each time", () => {
    const a = newVisitorId();
    const b = newVisitorId();
    expect(isVisitorId(a)).toBe(true);
    expect(a).not.toBe(b);
  });

  test("rejects missing or malformed values", () => {
    expect(isVisitorId(undefined)).toBe(false);
    expect(isVisitorId("")).toBe(false);
    expect(isVisitorId("someone@example.com")).toBe(false);
  });
});
