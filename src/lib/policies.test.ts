import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, test } from "vitest";

import {
  getPolicy,
  loadPolicies,
  parsePolicy,
  PolicyFileError,
} from "@/lib/policies";

const valid = `---
title: Expenses
summary: How to claim money back.
owner: finance
updated: 2026-12-01
---

## Who it applies to

Everyone.
`;

describe("loadPolicies", () => {
  test("loads all 8 policies from content/policies", async () => {
    const policies = await loadPolicies();

    expect(policies.map((p) => p.slug).sort()).toEqual([
      "code-of-conduct",
      "equipment",
      "expenses",
      "information-security",
      "purchasing",
      "remote-work",
      "time-off",
      "travel",
    ]);
    for (const policy of policies) {
      expect(policy.body.length).toBeGreaterThan(0);
      expect(policy.body.startsWith("---")).toBe(false);
    }
  });

  test("sorts the policies by title", async () => {
    const titles = (await loadPolicies()).map((p) => p.title);
    expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b)));
  });

  describe("with a folder of test files", () => {
    let dir: string;

    afterEach(async () => {
      await rm(dir, { recursive: true, force: true });
    });

    async function folder(files: Record<string, string>) {
      dir = await mkdtemp(path.join(tmpdir(), "policies-"));
      for (const [name, text] of Object.entries(files)) {
        await writeFile(path.join(dir, name), text);
      }
      return dir;
    }

    test("fails with a message that names the invalid file", async () => {
      await folder({
        "expenses.md": valid,
        "broken-policy.md": valid.replace("owner: finance", "owner: legal"),
      });

      const load = loadPolicies(dir);
      await expect(load).rejects.toThrow(PolicyFileError);
      await expect(load).rejects.toThrow(/broken-policy\.md/);
      await expect(load).rejects.toThrow(/owner/);
    });

    test("skips the CLAUDE.md notes file", async () => {
      await folder({ "expenses.md": valid, "CLAUDE.md": "# Notes\n" });

      expect((await loadPolicies(dir)).map((p) => p.slug)).toEqual([
        "expenses",
      ]);
    });

    test("getPolicy finds a policy by slug", async () => {
      await folder({ "expenses.md": valid });

      expect((await getPolicy("expenses", dir))?.title).toBe("Expenses");
      expect(await getPolicy("missing", dir)).toBeUndefined();
    });
  });
});

describe("parsePolicy", () => {
  test("returns the front matter, slug and trimmed body", () => {
    expect(parsePolicy("content/policies/expenses.md", valid)).toEqual({
      title: "Expenses",
      summary: "How to claim money back.",
      owner: "finance",
      updated: "2026-12-01",
      tags: [],
      slug: "expenses",
      body: "## Who it applies to\n\nEveryone.",
    });
  });

  test("rejects a file without front matter", () => {
    expect(() => parsePolicy("a.md", "# Just a heading\n")).toThrow(
      /a\.md: the file must start with front matter/,
    );
  });

  test("rejects YAML that does not parse", () => {
    expect(() =>
      parsePolicy("a.md", "---\ntitle: [unclosed\n---\nBody\n"),
    ).toThrow(/a\.md: the front matter is not valid YAML/);
  });

  test("rejects unknown keys, missing fields and bad dates", () => {
    const source = valid
      .replace("summary:", "sumary:")
      .replace("2026-12-01", "1 Dec 2026");
    const error = (() => {
      try {
        parsePolicy("a.md", source);
      } catch (e) {
        return e as Error;
      }
    })();

    expect(error?.message).toMatch(/sumary/);
    expect(error?.message).toMatch(/summary/);
    expect(error?.message).toMatch(/updated/);
  });

  test("rejects a file name that is not a slug", () => {
    expect(() => parsePolicy("Remote Work.md", valid)).toThrow(
      /lowercase words joined by hyphens/,
    );
  });
});
