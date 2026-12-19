import { PGlite } from "@electric-sql/pglite";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { pgliteClient, readOnlyQuery, type DbClient } from "./client";
import { createDbServer, MAX_ROWS } from "./tools";

let pg: PGlite;
let db: DbClient;
let client: Client;

beforeAll(async () => {
  pg = new PGlite();
  await pg.exec(`
    create table teams (
      id serial primary key,
      name text not null,
      created_at timestamptz default now()
    );
    insert into teams (name) values ('Ops'), ('Finance'), ('Support');
  `);
  db = pgliteClient(pg);

  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await createDbServer(db).connect(serverTransport);
  client = new Client({ name: "test", version: "0" });
  await client.connect(clientTransport);
});

afterAll(async () => {
  await client.close();
  await db.close();
});

async function call(name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  const [first] = result.content as { type: string; text: string }[];
  return { isError: result.isError === true, text: first.text };
}

async function teamCount() {
  const { rows } = await pg.query<{ n: number }>(
    "select count(*)::int as n from teams",
  );
  return rows[0].n;
}

describe("query", () => {
  it("returns rows for a read", async () => {
    const result = await call("query", {
      sql: "select name from teams order by id",
    });
    expect(result.isError).toBe(false);
    expect(JSON.parse(result.text)).toEqual({
      rowCount: 3,
      truncated: false,
      rows: [{ name: "Ops" }, { name: "Finance" }, { name: "Support" }],
    });
  });

  it("refuses a write before running it", async () => {
    const result = await call("query", {
      sql: "delete from teams",
    });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/^Refused:/);
    expect(await teamCount()).toBe(3);
  });

  it("refuses a write hidden in a WITH", async () => {
    const result = await call("query", {
      sql: "with gone as (delete from teams returning *) select * from gone",
    });
    expect(result.isError).toBe(true);
    expect(await teamCount()).toBe(3);
  });

  it("caps the rows it sends back", async () => {
    const result = await call("query", {
      sql: `select n from generate_series(1, ${MAX_ROWS + 5}) n`,
    });
    const body = JSON.parse(result.text);
    expect(body.rowCount).toBe(MAX_ROWS);
    expect(body.truncated).toBe(true);
    expect(body.rows).toHaveLength(MAX_ROWS);
    expect(body.rows.at(-1)).toEqual({ n: MAX_ROWS });
  });

  it("stops the database at the cap instead of reading every row", async () => {
    // Without the cursor this query would never finish.
    const result = await call("query", {
      sql: `with recursive t(n) as (select 1 union all select n + 1 from t)
            select n from t;  -- runs forever unless the fetch stops it`,
    });
    expect(result.isError).toBe(false);
    expect(JSON.parse(result.text).rowCount).toBe(MAX_ROWS);
  });

  it("runs EXPLAIN and SHOW", async () => {
    const explain = await call("query", { sql: "explain select * from teams" });
    expect(explain.isError).toBe(false);
    expect(explain.text).toContain("Seq Scan on teams");
    const show = await call("query", { sql: "show transaction_read_only" });
    expect(JSON.parse(show.text).rows).toEqual([
      { transaction_read_only: "on" },
    ]);
  });

  it("refuses a function with effects outside the transaction", async () => {
    const result = await call("query", {
      sql: "select pg_advisory_lock(1)",
    });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/pg_advisory_lock/);
  });

  it("reports a database error as a tool error", async () => {
    const result = await call("query", { sql: "select * from missing" });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/^Query failed:.*missing/);
  });
});

describe("read-only transaction", () => {
  it("blocks a write that gets past the statement check", async () => {
    // nextval writes to a sequence but reads as a plain SELECT, so only the
    // read-only transaction stops it.
    await expect(
      readOnlyQuery(db, "select nextval('teams_id_seq')"),
    ).rejects.toThrow(/read-only transaction/);
  });

  it("blocks a direct write", async () => {
    await expect(
      readOnlyQuery(db, "insert into teams (name) values ('Legal')"),
    ).rejects.toThrow(/read-only transaction/);
    expect(await teamCount()).toBe(3);
  });
});

describe("schema", () => {
  it("lists tables and their columns", async () => {
    const result = await call("schema");
    expect(result.isError).toBe(false);
    expect(JSON.parse(result.text)).toEqual({
      tables: [
        {
          schema: "public",
          table: "teams",
          columns: [
            { name: "id", type: "integer" },
            { name: "name", type: "text" },
            { name: "created_at", type: "timestamp with time zone" },
          ],
        },
      ],
    });
  });
});

describe("describe-table", () => {
  it("returns one table's columns and types", async () => {
    const result = await call("describe-table", { table: "teams" });
    expect(result.isError).toBe(false);
    const body = JSON.parse(result.text);
    expect(body.schema).toBe("public");
    expect(body.table).toBe("teams");
    expect(body.columns).toEqual([
      {
        name: "id",
        type: "integer",
        nullable: false,
        default: "nextval('teams_id_seq'::regclass)",
      },
      { name: "name", type: "text", nullable: false, default: null },
      {
        name: "created_at",
        type: "timestamp with time zone",
        nullable: true,
        default: "now()",
      },
    ]);
  });

  it("accepts a schema-qualified name", async () => {
    const result = await call("describe-table", { table: "public.teams" });
    expect(result.isError).toBe(false);
    expect(JSON.parse(result.text).columns).toHaveLength(3);
  });

  it("reports an unknown table", async () => {
    const result = await call("describe-table", { table: "nope" });
    expect(result.isError).toBe(true);
    expect(result.text).toMatch(/^Unknown table: nope/);
  });
});
