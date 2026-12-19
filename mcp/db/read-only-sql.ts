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

function isIdentChar(ch: string | undefined): boolean {
  return ch !== undefined && /[A-Za-z0-9_$\u0080-\uffff]/.test(ch);
}

export type SqlCheck = { ok: true } | { ok: false; reason: string };

// Blanks out comments, string literals, dollar-quoted bodies and quoted
// identifiers so their contents cannot hide or fake a keyword or semicolon.
// Returns null when one of them is never closed.
export function stripLiterals(sql: string): string | null {
  let out = "";
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];
    if (ch === "-" && next === "-") {
      const end = sql.indexOf("\n", i);
      i = end === -1 ? sql.length : end;
      out += " ";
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
      i = j;
      out += " ";
    } else if (ch === "'" || ch === '"') {
      // In an E'...' string a backslash escapes the next character, so \'
      // does not close it. Elsewhere a doubled quote is the only escape, and
      // this loop reads it as a close followed by a reopen.
      const escapes =
        ch === "'" && /[eE]/.test(sql[i - 1] ?? "") && !isIdentChar(sql[i - 2]);
      let j = i + 1;
      while (j < sql.length && sql[j] !== ch)
        j += escapes && sql[j] === "\\" ? 2 : 1;
      if (j >= sql.length) return null;
      i = j + 1;
      out += ch === "'" ? " '' " : ' "" ';
    } else if (ch === "$" && !isIdentChar(sql[i - 1])) {
      // $tag$ only opens a dollar quote at the start of a token; inside a
      // name like a$b$ the dollar signs are part of the name.
      const tag = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i));
      if (tag) {
        const end = sql.indexOf(tag[0], i + tag[0].length);
        if (end === -1) return null;
        i = end + tag[0].length;
        out += " '' ";
      } else {
        out += ch;
        i++;
      }
    } else {
      out += ch;
      i++;
    }
  }
  return out;
}

export function checkReadOnlySql(sql: string): SqlCheck {
  const stripped = stripLiterals(sql);
  if (stripped === null) {
    return { ok: false, reason: "The SQL has an unclosed quote or comment." };
  }

  const body = stripped.trim().replace(/;\s*$/, "");
  if (body === "") return { ok: false, reason: "The SQL is empty." };
  if (body.includes(";")) {
    return { ok: false, reason: "Send one statement at a time." };
  }

  const words = body.toLowerCase().match(/[a-z_][a-z0-9_$]*/g) ?? [];
  if (!READ_STARTS.has(words[0] ?? "")) {
    return {
      ok: false,
      reason: "Only SELECT, WITH ... SELECT, EXPLAIN and SHOW are allowed.",
    };
  }

  // SHOW takes a setting name, which can share a name with a write word.
  if (words[0] === "show") return { ok: true };

  const write = words.find((word) => WRITE_WORDS.has(word));
  if (write) {
    return {
      ok: false,
      reason: `"${write.toUpperCase()}" can write or change state, so the query was refused.`,
    };
  }
  return { ok: true };
}
