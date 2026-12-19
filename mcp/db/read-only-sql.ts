// The first of two guards against writes: refuse any SQL that is not a single
// read. The second guard is the read-only transaction each query runs in (see
// client.ts), so this check can stay conservative and reject anything unsure.

const READ_STARTS = new Set(["select", "with", "explain", "show"]);

// A statement that starts with SELECT, WITH or EXPLAIN can still write through
// one of these: a data-modifying CTE (WITH x AS (DELETE ...)), SELECT INTO,
// FOR UPDATE, or EXPLAIN on a write (EXPLAIN ANALYZE runs it). Other write
// commands cannot appear inside those statements, since they would have to
// start the statement. Quoted names are blanked out before this check, so a
// column has to be named one of these bare words to be rejected by mistake.
const WRITE_WORDS = new Set([
  "insert",
  "update",
  "delete",
  "merge",
  "into",
  "create",
  "execute",
  "declare",
]);

// Built-in functions with effects that a read-only transaction does not stop:
// session-level advisory locks and settings outlive the transaction, dblink
// opens its own connection, query_to_xml runs a SQL string the check never
// sees, and the rest signal backends, touch server files or change server
// state. A function name starting with one of these is refused, quoted or
// not. This list cannot know about user-defined functions, so the connection
// should still use a role that can only read.
const UNSAFE_FUNCTION_PREFIXES = [
  "pg_advisory_",
  "pg_try_advisory_",
  "set_config",
  "dblink",
  "query_to_xml",
  "cursor_to_xml",
  "pg_terminate_backend",
  "pg_cancel_backend",
  "pg_signal_backend",
  "pg_reload_conf",
  "pg_rotate_logfile",
  "pg_switch_wal",
  "pg_create_",
  "pg_drop_replication_slot",
  "pg_replication_",
  "pg_logical_",
  "pg_promote",
  "pg_wal_replay_",
  "pg_backup_",
  "pg_stat_reset",
  "pg_read_file",
  "pg_read_binary_file",
  "pg_ls_",
  "pg_stat_file",
  "pg_file_",
  "lo_",
  "pg_notify",
  "pg_sleep",
];

function isIdentChar(ch: string | undefined): boolean {
  return ch !== undefined && /[A-Za-z0-9_$\u0080-\uffff]/.test(ch);
}

type Stripped = { code: string; quotedNames: string[] };

// Blanks out comments, string literals, dollar-quoted bodies and quoted
// identifiers so their contents cannot hide or fake a keyword or semicolon.
// The result keeps the input's length, so a position in `code` is the same
// position in the input. Returns null when one of them is never closed.
function stripLiterals(sql: string): Stripped | null {
  let code = "";
  const quotedNames: string[] = [];
  let i = 0;
  const blank = (end: number, edge = "") => {
    const inner = end - i - edge.length * 2;
    code += edge + " ".repeat(inner) + edge;
    i = end;
  };
  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];
    if (ch === "-" && next === "-") {
      const end = sql.indexOf("\n", i);
      blank(end === -1 ? sql.length : end);
    } else if (ch === "/" && next === "*") {
      // Postgres block comments nest.
      let depth = 1;
      let j = i + 2;
      while (j < sql.length && depth > 0) {
        if (sql[j] === "/" && sql[j + 1] === "*") {
          depth++;
          j += 2;
        } else if (sql[j] === "*" && sql[j + 1] === "/") {
          depth--;
          j += 2;
        } else {
          j++;
        }
      }
      if (depth > 0) return null;
      blank(j);
    } else if (ch === "'" || ch === '"') {
      // In an E'...' string a backslash escapes the next character, so \'
      // does not close it. Elsewhere a doubled quote is the only escape, and
      // this loop reads it as a close followed by a reopen.
      const escapes =
        ch === "'" && /[eE]/.test(sql[i - 1] ?? "") && !isIdentChar(sql[i - 2]);
      let j = i + 1;
      while (j < sql.length && sql[j] !== ch) {
        j += escapes && sql[j] === "\\" ? 2 : 1;
      }
      if (j >= sql.length) return null;
      if (ch === '"') quotedNames.push(sql.slice(i + 1, j).toLowerCase());
      blank(j + 1, ch);
    } else if (ch === "$" && !isIdentChar(sql[i - 1])) {
      // $tag$ only opens a dollar quote at the start of a token; inside a
      // name like a$b$ the dollar signs are part of the name.
      const tag = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i));
      if (tag) {
        const end = sql.indexOf(tag[0], i + tag[0].length);
        if (end === -1) return null;
        blank(end + tag[0].length, "'");
      } else {
        code += ch;
        i++;
      }
    } else {
      code += ch;
      i++;
    }
  }
  return { code, quotedNames };
}

export type SqlCheck =
  | {
      ok: true;
      // The statement without a trailing semicolon or anything after it.
      statement: string;
      // The first keyword: select, with, explain or show.
      kind: string;
    }
  | { ok: false; reason: string };

export function checkReadOnlySql(sql: string): SqlCheck {
  const stripped = stripLiterals(sql);
  if (stripped === null) {
    return { ok: false, reason: "The SQL has an unclosed quote or comment." };
  }
  const { code, quotedNames } = stripped;

  // Cut at a trailing semicolon. Any other semicolon means a second statement.
  const semicolon = code.indexOf(";");
  const end =
    semicolon !== -1 && code.slice(semicolon + 1).trim() === ""
      ? semicolon
      : code.length;
  const body = code.slice(0, end);
  if (body.trim() === "") return { ok: false, reason: "The SQL is empty." };
  if (body.includes(";")) {
    return { ok: false, reason: "Send one statement at a time." };
  }

  const words = body.toLowerCase().match(/[a-z_][a-z0-9_$]*/g) ?? [];
  const kind = words[0] ?? "";
  if (!READ_STARTS.has(kind)) {
    return {
      ok: false,
      reason: "Only SELECT, WITH ... SELECT, EXPLAIN and SHOW are allowed.",
    };
  }
  const statement = sql.slice(0, end).trim();

  // SHOW takes a setting name, which can share a name with a write word.
  if (kind === "show") return { ok: true, statement, kind };

  const write = words.find((word) => WRITE_WORDS.has(word));
  if (write) {
    return {
      ok: false,
      reason: `"${write.toUpperCase()}" can write or change state, so the query was refused.`,
    };
  }

  // U&"..." names can spell any function with escapes, so refuse them.
  if (/u&\s*"/i.test(body)) {
    return { ok: false, reason: 'U&"..." names are not allowed.' };
  }
  const unsafe = [...words, ...quotedNames].find((name) =>
    UNSAFE_FUNCTION_PREFIXES.some((prefix) => name.startsWith(prefix)),
  );
  if (unsafe) {
    return {
      ok: false,
      reason: `${unsafe} can have effects outside a read-only transaction, so the query was refused.`,
    };
  }
  return { ok: true, statement, kind };
}
