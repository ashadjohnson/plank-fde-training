import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";

import { config } from "@/lib/config";

export type Driver = "postgres" | "pglite";

/** postgres.js for a server URL, embedded PGlite for everything else. */
export function pickDriver(url: string | undefined): Driver {
  return url && /^postgres(ql)?:\/\//i.test(url) ? "postgres" : "pglite";
}

type Runner = (text: string, params: unknown[]) => Promise<unknown[]>;

// The runner lives on globalThis so that dev-server hot reloads reuse one
// connection pool or PGlite instance instead of opening a new one each time.
const RUNNER_KEY = "__workbotDb";
type GlobalWithRunner = typeof globalThis & { [RUNNER_KEY]?: Runner };

function createRunner(url: string | undefined): Runner {
  if (pickDriver(url) === "postgres") {
    const sql = postgres(url as string);
    return async (text, params) =>
      sql.unsafe(text, params as postgres.ParameterOrJSON<never>[]);
  }
  // No URL means an in-memory database that disappears with the process.
  const ready = PGlite.create(url ?? "memory://");
  return async (text, params) => {
    const db = await ready;
    const result = await db.query(text, params);
    return result.rows;
  };
}

function runner(): Runner {
  const g = globalThis as GlobalWithRunner;
  return (g[RUNNER_KEY] ??= createRunner(config.databaseUrl));
}

/**
 * Runs one parameterized statement and returns its rows. Refer to values as
 * $1, $2 in `text`; they are sent separately and never spliced into the SQL.
 */
export async function query<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  return (await runner()(text, params)) as T[];
}
