import { describe, expect, test, vi } from "vitest";

// Force the PGlite path even if DATABASE_URL is set in the shell.
vi.mock("@/lib/config", () => ({ config: { databaseUrl: undefined } }));

import { pickDriver, query } from "./db";

describe("pickDriver", () => {
  test("uses postgres.js for postgres:// and postgresql:// URLs", () => {
    expect(pickDriver("postgres://u:p@host:5432/db")).toBe("postgres");
    expect(pickDriver("postgresql://u:p@host/db")).toBe("postgres");
  });

  test("uses PGlite when the URL is unset or not a server URL", () => {
    expect(pickDriver(undefined)).toBe("pglite");
    expect(pickDriver("")).toBe("pglite");
    expect(pickDriver("./.pglite")).toBe("pglite");
    expect(pickDriver("memory://")).toBe("pglite");
  });
});

describe("query on PGlite", () => {
  test("binds parameters and returns rows", async () => {
    const rows = await query<{ sum: number; label: string }>(
      "select $1::int + $2::int as sum, $3::text as label",
      [2, 3, "five"],
    );
    expect(rows).toEqual([{ sum: 5, label: "five" }]);
  });

  test("keeps data between calls on the same database", async () => {
    await query("create table notes (id serial primary key, body text)");
    await query("insert into notes (body) values ($1), ($2)", ["a", "b"]);
    const rows = await query<{ body: string }>(
      "select body from notes order by id",
    );
    expect(rows.map((r) => r.body)).toEqual(["a", "b"]);
  });
});
