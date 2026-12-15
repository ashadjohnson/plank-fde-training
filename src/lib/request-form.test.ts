import { describe, expect, test } from "vitest";

import { parseRequestForm } from "./request-form";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [k, v] of Object.entries(fields)) data.set(k, v);
  return data;
}

describe("parseRequestForm", () => {
  test("returns the validated fields for a valid form", () => {
    const result = parseRequestForm(
      form({
        title: " Refund ",
        details: "",
        team: "finance",
        priority: "high",
      }),
    );
    expect(result).toEqual({
      ok: true,
      data: { title: "Refund", details: "", team: "finance", priority: "high" },
    });
  });

  test("returns an error per invalid field and echoes the values back", () => {
    const result = parseRequestForm(
      form({ title: "  ", details: "x", team: "legal", priority: "medium" }),
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toEqual({
      title: ["Enter a title."],
      team: ["Pick a team from the list."],
    });
    expect(result.values).toMatchObject({ title: "  ", team: "legal" });
  });
});
