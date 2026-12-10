import { describe, expect, test } from "vitest";

import { POST } from "./route";
import { echoMessageResponse } from "./types";

const url = "http://localhost/api/echo";

describe("/api/echo", () => {
  test("POST echoes the message", async () => {
    const res = await POST(
      new Request(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "hello" }),
      }),
    );
    expect(res.status).toBe(200);
    expect(echoMessageResponse.parse(await res.json()).message).toBe("hello");
  });

  test("rejects invalid input with 400 and the issues", async () => {
    const res = await POST(
      new Request(url, {
        method: "POST",
        body: JSON.stringify({ message: "" }),
      }),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.issues[0].path).toEqual(["message"]);
  });

  test("rejects a message over 1000 characters with 400", async () => {
    const res = await POST(
      new Request(url, {
        method: "POST",
        body: JSON.stringify({ message: "a".repeat(1001) }),
      }),
    );
    expect(res.status).toBe(400);
  });
});
