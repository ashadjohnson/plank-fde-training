import { NextRequest } from "next/server";
import { describe, expect, test } from "vitest";

import { isVisitorId } from "@/lib/visitor";

import { proxy } from "./proxy";

describe("proxy", () => {
  test("sets a visitor cookie on the first visit", () => {
    const response = proxy(new NextRequest("https://workbot.test/requests"));
    const cookie = response.cookies.get("visitor");
    expect(isVisitorId(cookie?.value)).toBe(true);
    expect(cookie).toMatchObject({
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: true,
    });
    // The id is forwarded on the request so the first render can read it.
    expect(response.headers.get("x-middleware-request-cookie")).toContain(
      `visitor=${cookie?.value}`,
    );
  });

  test("keeps an existing visitor id", () => {
    const id = "0b6c7f6e-3b0a-4c39-9f3e-6a4a2b9f1c2d";
    const response = proxy(
      new NextRequest("https://workbot.test/", {
        headers: { cookie: `visitor=${id}` },
      }),
    );
    expect(response.cookies.get("visitor")).toBeUndefined();
  });

  test("replaces a malformed visitor cookie", () => {
    const response = proxy(
      new NextRequest("https://workbot.test/", {
        headers: { cookie: "visitor=not-an-id" },
      }),
    );
    expect(isVisitorId(response.cookies.get("visitor")?.value)).toBe(true);
  });
});
