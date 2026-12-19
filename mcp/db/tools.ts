import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";

import { readOnlyQuery, type DbClient, type Row } from "./client";
import { checkReadOnlySql } from "./read-only-sql";

// The most rows the query tool sends back, so one SELECT cannot flood the
// agent's context or load a whole table into memory.
export const MAX_ROWS = 200;

// SELECT and WITH run through a cursor so Postgres only produces the rows
// that are fetched: one more than MAX_ROWS, to tell whether there were more.
// EXPLAIN and SHOW cannot be declared as cursors, and return few rows.
// `statement` has passed checkReadOnlySql, so it is a single read.
async function runCapped(
  db: DbClient,
  statement: string,
  kind: string,
): Promise<Row[]> {
  return db.readOnly(async (query) => {
    if (kind !== "select" && kind !== "with") return query(statement);
    await query(`declare mcp_query no scroll cursor for ${statement}`);
    return query(`fetch forward ${MAX_ROWS + 1} from mcp_query`);
  });
}

const SYSTEM_SCHEMAS = ["pg_catalog", "information_schema", "pg_toast"];

const COLUMNS_SQL = `
  select c.table_schema, c.table_name, c.column_name, c.data_type,
         c.is_nullable, c.column_default
  from information_schema.columns c
  join information_schema.tables t
    on t.table_schema = c.table_schema and t.table_name = c.table_name
  where c.table_schema <> all($1::text[])
    and t.table_type in ('BASE TABLE', 'VIEW')`;

type ColumnRow = {
  table_schema: string;
  table_name: string;
  column_name: string;
  data_type: string;
  is_nullable: "YES" | "NO";
  column_default: string | null;
};

function text(value: unknown): CallToolResult {
  const body =
    typeof value === "string"
      ? value
      : JSON.stringify(
          value,
          (_key, v) => (typeof v === "bigint" ? v.toString() : v),
          2,
        );
  return { content: [{ type: "text", text: body }] };
}

function error(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function column(row: ColumnRow) {
  return {
    name: row.column_name,
    type: row.data_type,
    nullable: row.is_nullable === "YES",
    default: row.column_default,
  };
}

// Accepts "table" or "schema.table". A bare name looks in public first, then
// in any other schema that has a table by that name.
function splitTableName(name: string): { schema?: string; table: string } {
  const dot = name.indexOf(".");
  if (dot === -1) return { table: name };
  return { schema: name.slice(0, dot), table: name.slice(dot + 1) };
}

export function registerDbTools(server: McpServer, db: DbClient): void {
  server.registerTool(
    "query",
    {
      title: "Run a read-only SQL query",
      description:
        "Runs one SELECT, WITH ... SELECT, EXPLAIN or SHOW statement in a " +
        `read-only transaction and returns up to ${MAX_ROWS} rows as JSON. ` +
        "Statements that write are refused.",
      inputSchema: {
        sql: z.string().min(1).describe("One read-only SQL statement."),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ sql }) => {
      const check = checkReadOnlySql(sql);
      if (!check.ok) return error(`Refused: ${check.reason}`);
      let rows: Row[];
      try {
        rows = await runCapped(db, check.statement, check.kind);
      } catch (err) {
        return error(`Query failed: ${errorMessage(err)}`);
      }
      const truncated = rows.length > MAX_ROWS;
      if (truncated) rows = rows.slice(0, MAX_ROWS);
      return text({ rowCount: rows.length, truncated, rows });
    },
  );

  server.registerTool(
    "schema",
    {
      title: "List tables and columns",
      description:
        "Returns every table and view outside the system schemas, with each " +
        "column's name and type.",
      annotations: { readOnlyHint: true },
    },
    async () => {
      let rows: Row[];
      try {
        rows = await readOnlyQuery(
          db,
          `${COLUMNS_SQL} order by c.table_schema, c.table_name, c.ordinal_position`,
          [SYSTEM_SCHEMAS],
        );
      } catch (err) {
        return error(`Could not read the schema: ${errorMessage(err)}`);
      }
      const tables = new Map<
        string,
        {
          schema: string;
          table: string;
          columns: { name: string; type: string }[];
        }
      >();
      for (const row of rows as ColumnRow[]) {
        const key = `${row.table_schema}.${row.table_name}`;
        let entry = tables.get(key);
        if (!entry) {
          entry = {
            schema: row.table_schema,
            table: row.table_name,
            columns: [],
          };
          tables.set(key, entry);
        }
        entry.columns.push({ name: row.column_name, type: row.data_type });
      }
      return text({ tables: [...tables.values()] });
    },
  );

  server.registerTool(
    "describe-table",
    {
      title: "Describe one table",
      description:
        "Returns one table's columns with their types, whether they allow " +
        "null, and their defaults. Takes a table name or schema.table.",
      inputSchema: {
        table: z
          .string()
          .min(1)
          .describe('A table name, such as "requests" or "public.requests".'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ table: name }) => {
      const { schema, table } = splitTableName(name);
      let rows: Row[];
      try {
        rows = await readOnlyQuery(
          db,
          `${COLUMNS_SQL}
             and c.table_name = $2
             and ($3::text is null or c.table_schema = $3)
           order by c.table_schema = 'public' desc, c.table_schema, c.ordinal_position`,
          [SYSTEM_SCHEMAS, table, schema ?? null],
        );
      } catch (err) {
        return error(`Could not describe ${name}: ${errorMessage(err)}`);
      }
      const columns = rows as ColumnRow[];
      if (columns.length === 0) {
        return error(
          `Unknown table: ${name}. Use the schema tool to list tables.`,
        );
      }
      // With a bare name that exists in more than one schema, describe the
      // first one in the sort order (public, then alphabetical).
      const found = columns[0].table_schema;
      return text({
        schema: found,
        table,
        columns: columns.filter((c) => c.table_schema === found).map(column),
      });
    },
  );
}

export function createDbServer(db: DbClient): McpServer {
  const server = new McpServer({ name: "workbot-db", version: "0.1.0" });
  registerDbTools(server, db);
  return server;
}
