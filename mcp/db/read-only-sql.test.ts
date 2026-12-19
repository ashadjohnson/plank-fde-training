import { describe, expect, it } from "vitest";

import { checkReadOnlySql } from "./read-only-sql";

describe("checkReadOnlySql", () => {
  it.each([
    "select 1",
    "SELECT * FROM teams WHERE name = 'Ops';",
    "with t as (select 1 as n) select n from t",
    "explain select * from teams",
    "explain analyze select * from teams",
    "show search_path",
    "select 'insert into x; drop table y' as note",
    'select "update" from t',
    "select 1 -- ; delete from teams",
    "select 1 /* ; delete /* nested */ from teams */",
    "select $$; delete from teams$$",
    "select $tag$ insert $tag$",
    "select E'it\\'s; delete' as s",
    "select created_at, deleted_at from teams",
    "select current_setting('search_path')",
  ])("allows %s", (sql) => {
    expect(checkReadOnlySql(sql)).toMatchObject({ ok: true });
  });

  it("returns the statement without a trailing semicolon or comment", () => {
    expect(checkReadOnlySql("  SELECT ';' ;  -- done\n")).toEqual({
      ok: true,
      statement: "SELECT ';'",
      kind: "select",
    });
    expect(checkReadOnlySql("select 1 -- note")).toEqual({
      ok: true,
      statement: "select 1 -- note",
      kind: "select",
    });
  });

  it.each([
    ["", /empty/],
    ["   ;  ", /empty/],
    ["delete from teams", /Only SELECT/],
    ["insert into teams (name) values ('x')", /Only SELECT/],
    ["update teams set name = 'x'", /Only SELECT/],
    ["drop table teams", /Only SELECT/],
    ["set transaction read write", /Only SELECT/],
    ["commit", /Only SELECT/],
    ["select 1; delete from teams", /one statement/],
    ["select 1; commit; delete from teams", /one statement/],
    [
      "with gone as (delete from teams returning *) select * from gone",
      /DELETE/,
    ],
    ["with t as (select 1) insert into teams select * from t", /INSERT/],
    ["explain analyze delete from teams", /DELETE/],
    ["explain create table x as select 1", /CREATE/],
    ["select * into copy_of_teams from teams", /INTO/],
    ["select * from teams for update", /UPDATE/],
    ["select 'unclosed", /unclosed/],
    ["select 1 /* unclosed", /unclosed/],
    // An escaped quote in an E string does not end it, so the rest is code.
    ["select E'\\'' ; delete from teams; -- '", /one statement/],
    ["select pg_advisory_lock(1)", /pg_advisory_lock/],
    ["select pg_catalog.pg_try_advisory_lock(1)", /pg_try_advisory_lock/],
    ['select "pg_advisory_lock"(1)', /pg_advisory_lock/],
    ['select U&"pg_advisory_lock"(1)', /U&/],
    ["select set_config('statement_timeout', '0', false)", /set_config/],
    ["select * from dblink('db', 'delete from teams') as t(x int)", /dblink/],
    ["select query_to_xml('select 1', true, true, '')", /query_to_xml/],
    ["select pg_terminate_backend(123)", /pg_terminate_backend/],
    ["select pg_read_file('/etc/passwd')", /pg_read_file/],
    ["select pg_sleep(60)", /pg_sleep/],
    // Dollar signs inside a name are not a dollar quote.
    ["select x$b$ ; delete from teams; -- $b$", /one statement/],
  ])("refuses %s", (sql, reason) => {
    const result = checkReadOnlySql(sql);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toMatch(reason);
  });
});
