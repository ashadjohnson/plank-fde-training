import type { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";

import { config } from "@/lib/config";

export type Driver = "postgres" | "pglite";

/**
 * postgres.js for a server URL, embedded PGlite for everything else. Throws
 * on any other `scheme://` value, so a mistyped server URL fails loudly
 * instead of quietly becoming a local database named after the credentials.
 */
export function pickDriver(url: string | undefined): Driver {
  if (url && /^postgres(ql)?:\/\//i.test(url)) return "postgres";
  if (url && /^[a-z][a-z0-9+.-]*:\/\//i.test(url) && url !== "memory://") {
    throw new Error(
      "DATABASE_URL must start with postgres:// or postgresql://, be memory://, or be a PGlite data directory path.",
    );
  }
  return "pglite";
}

type Runner = (text: string, params: unknown[]) => Promise<unknown[]>;

// The runner lives on globalThis so that dev-server hot reloads reuse one
// connection pool or PGlite instance instead of opening a new one each time.
const RUNNER_KEY = "__workbotDb";
type GlobalWithRunner = typeof globalThis & { [RUNNER_KEY]?: Runner };

// postgres.js rejects undefined; PGlite turns it into null. Match PGlite.
const normalize = (params: unknown[]) => params.map((p) => p ?? null);

function postgresRunner(url: string): Runner {
  // Serverless instances each hold their own pool, so keep it small and let
  // idle connections close instead of piling up on the database.
  const sql = postgres(url, { max: 5, idle_timeout: 20, connect_timeout: 10 });
  return async (text, params) =>
    Array.from(
      await sql.unsafe(
        text,
        normalize(params) as postgres.ParameterOrJSON<never>[],
      ),
    );
}

function pgliteRunner(dataDir: string): Runner {
  let ready: Promise<PGlite> | undefined;
  return async (text, params) => {
    // Loaded on first use so postgres:// deployments never load the WASM.
    ready ??= import("@electric-sql/pglite").then(({ PGlite }) =>
      PGlite.create(dataDir),
    );
    let db: PGlite;
    try {
      db = await ready;
    } catch (error) {
      ready = undefined; // Let the next call try again instead of failing forever.
      throw error;
    }
    return (await db.query(text, normalize(params))).rows;
  };
}

function runner(): Runner {
  const g = globalThis as GlobalWithRunner;
  const url = config.databaseUrl;
  // No URL means an in-memory database that disappears with the process.
  return (g[RUNNER_KEY] ??=
    pickDriver(url) === "postgres"
      ? postgresRunner(url as string)
      : pgliteRunner(url ?? "memory://"));
}

/**
 * Runs one parameterized statement and returns its rows. Refer to values as
 * $1, $2 in `text`; they are sent separately and never spliced into the SQL,
 * so keep `text` a constant and never build it from user input.
 */
export async function query<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  return (await runner()(text, params)) as T[];
}
