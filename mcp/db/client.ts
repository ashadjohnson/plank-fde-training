import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";

export type Row = Record<string, unknown>;

export type Query = (sql: string, params?: unknown[]) => Promise<Row[]>;

// What the tools need from a database: run statements inside one read-only
// transaction. Both adapters below send each statement with the extended
// protocol, which refuses more than one statement per call, so a
// "COMMIT; DROP ..." cannot end the read-only transaction early.
export interface DbClient {
  readOnly<T>(fn: (query: Query) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export function readOnlyQuery(
  db: DbClient,
  sql: string,
  params?: unknown[],
): Promise<Row[]> {
  return db.readOnly((query) => query(sql, params));
}

// Keeps a slow query from holding a connection forever.
const STATEMENT_TIMEOUT = "10s";

export function pgliteClient(db: PGlite): DbClient {
  return {
    readOnly(fn) {
      return db.transaction(async (tx) => {
        await tx.exec("SET TRANSACTION READ ONLY");
        await tx.exec(`SET LOCAL statement_timeout = '${STATEMENT_TIMEOUT}'`);
        return fn(async (sql, params = []) => {
          const result = await tx.query<Row>(sql, params);
          return result.rows;
        });
      });
    },
    close: () => db.close(),
  };
}

export function postgresClient(sql: postgres.Sql): DbClient {
  return {
    async readOnly(fn) {
      const result = await sql.begin("read only", async (tx) => {
        await tx.unsafe(`SET LOCAL statement_timeout = '${STATEMENT_TIMEOUT}'`);
        const value = await fn(async (query, params = []) => {
          // simple: false keeps the extended protocol even with no parameters.
          const rows = await tx.unsafe(
            query,
            params as postgres.ParameterOrJSON<never>[],
            { simple: false },
          );
          return [...rows] as Row[];
        });
        return value;
      });
      return result as Awaited<ReturnType<typeof fn>>;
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
