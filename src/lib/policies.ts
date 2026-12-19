import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { parse as parseYaml } from "yaml";
import { z } from "zod";

import { teams } from "@/lib/requests";

/** Where the policy files live, relative to the project root. */
export const POLICIES_DIR = path.join(process.cwd(), "content", "policies");

/** Files in the folder that are notes for authors, not policies. */
const IGNORED_FILES = new Set(["CLAUDE.md", "AGENTS.md", "README.md"]);

/** A slug is lowercase words joined by single hyphens, like `remote-work`. */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * The front matter every policy file starts with. Unknown keys are rejected so
 * a typo such as `sumary` fails instead of being dropped. Keep
 * `content/policies/CLAUDE.md` in step with this schema.
 */
export const policyFrontMatter = z.strictObject({
  title: z.string().trim().min(1).max(80),
  summary: z.string().trim().min(1).max(200),
  owner: z.enum(teams),
  updated: z.iso.date(),
  tags: z.array(z.string().trim().min(1)).default([]),
});

export type PolicyFrontMatter = z.infer<typeof policyFrontMatter>;

export type Policy = PolicyFrontMatter & {
  /** The file name without `.md`, used in the address `/policies/<slug>`. */
  slug: string;
  /** The Markdown after the front matter, trimmed. */
  body: string;
};

/** Thrown when a policy file cannot be read as a policy. Names the file. */
export class PolicyFileError extends Error {
  constructor(
    readonly file: string,
    detail: string,
  ) {
    super(`Invalid policy file ${file}: ${detail}`);
    this.name = "PolicyFileError";
  }
}

const FENCED = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/;

/**
 * Turns one file's text into a policy. `file` is the path used in error
 * messages; the slug comes from its base name.
 */
export function parsePolicy(file: string, source: string): Policy {
  const slug = path.basename(file, ".md");
  if (!SLUG.test(slug)) {
    throw new PolicyFileError(
      file,
      "the file name must be lowercase words joined by hyphens, ending in .md.",
    );
  }

  const match = FENCED.exec(source.replace(/^\uFEFF/, ""));
  if (!match) {
    throw new PolicyFileError(
      file,
      "the file must start with front matter between two --- lines.",
    );
  }
  const [, yamlText, body] = match;

  let data: unknown;
  try {
    data = parseYaml(yamlText);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new PolicyFileError(
      file,
      `the front matter is not valid YAML.\n${reason}`,
    );
  }

  const result = policyFrontMatter.safeParse(data ?? {});
  if (!result.success) {
    throw new PolicyFileError(
      file,
      `the front matter does not match the schema.\n${z.prettifyError(result.error)}`,
    );
  }

  return { ...result.data, slug, body: body.trim() };
}

/**
 * Reads and validates every policy in `dir`, sorted by title. Throws a
 * {@link PolicyFileError} naming a file that is not a valid policy.
 */
export async function loadPolicies(dir = POLICIES_DIR): Promise<Policy[]> {
  const names = (await readdir(dir))
    .filter((name) => name.endsWith(".md") && !IGNORED_FILES.has(name))
    .sort();

  const policies = await Promise.all(
    names.map(async (name) => {
      const full = path.join(dir, name);
      const shown = path.relative(process.cwd(), full) || full;
      return parsePolicy(shown, await readFile(full, "utf8"));
    }),
  );

  return policies.sort((a, b) => a.title.localeCompare(b.title));
}

/** The policy with this slug, or `undefined` if there is none. */
export async function getPolicy(
  slug: string,
  dir = POLICIES_DIR,
): Promise<Policy | undefined> {
  return (await loadPolicies(dir)).find((policy) => policy.slug === slug);
}
