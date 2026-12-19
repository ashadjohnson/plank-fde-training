import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";

export type Row = Record<string, unknown>;

// What the tools need from a database: run one statement inside a read-only
// transaction and get its rows back. Both adapters below send the statement
// with the extended protocol, which refuses more than one statement, so a
// "COMMIT; DROP ..." cannot end the read-only transaction early.
export interface DbClient {
  readOnlyQuery(sql: string, params?: unknown[]): Promise<Row[]>;
  close(): Promise<void>;
}

// Keeps a slow query from holding a connection forever.
const STATEMENT_TIMEOUT = "10s";

export function pgliteClient(db: PGlite): DbClient {
  return {
    async readOnlyQuery(sql, params = []) {
      return db.transaction(async (tx) => {
        await tx.exec("SET TRANSACTION READ ONLY");
        await tx.exec(`SET LOCAL statement_timeout = '${STATEMENT_TIMEOUT}'`);
        const result = await tx.query<Row>(sql, params);
        return result.rows;
      });
    },
    close: () => db.close(),
  };
}

export function postgresClient(sql: postgres.Sql): DbClient {
  return {
    async readOnlyQuery(query, params = []) {
      const rows = await sql.begin("read only", async (tx) => {
        await tx.unsafe(`SET LOCAL statement_timeout = '${STATEMENT_TIMEOUT}'`);
        // simple: false keeps the extended protocol even with no parameters.
        return tx.unsafe(query, params as postgres.ParameterOrJSON<never>[], {
          simple: false,
        });
      });
      return [...rows] as Row[];
    },
    close: () => sql.end(),
  };
}

// Opens a connection from a URL: postgres.js for postgres:// and
// postgresql://, PGlite for anything else (a data directory path, or
// memory:// for a throwaway database).
export function openDb(url: string): DbClient {
  if (/^postgres(ql)?:\/\//.test(url)) {
    return postgresClient(postgres(url, { max: 1 }));
  }
  return pgliteClient(new PGlite(url));
}
