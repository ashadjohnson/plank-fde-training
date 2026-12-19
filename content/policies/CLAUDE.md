# Company policies

Each Markdown file in this folder is one company policy, one policy per file. `src/lib/policies.ts` reads them with `loadPolicies()` and validates the front matter with the `policyFrontMatter` Zod schema. This file is skipped by the loader. Pages at `/policies` that render them come later (WB-16).

## Front matter

Every policy starts with YAML front matter between two `---` lines. These are all the fields; any other key fails validation, so a typo like `sumary` is caught.

| Field     | Type                                        | Required | Notes                                                                   |
| --------- | ------------------------------------------- | -------- | ----------------------------------------------------------------------- |
| `title`   | string, 1 to 80 characters                  | yes      | Shown as the page heading. Plain words, no "Policy" suffix.             |
| `summary` | string, 1 to 200 characters                 | yes      | One sentence saying what the policy covers, for lists and search.       |
| `owner`   | `operations`, `finance` or `support`        | yes      | The team that maintains the policy and answers questions about it.      |
| `updated` | date as `YYYY-MM-DD`                        | yes      | The last time the rules changed. Leave it alone for typo fixes.         |
| `tags`    | list of non-empty strings                   | no       | Defaults to `[]`. Lowercase single words, such as `[money, travel]`.    |

If you change a field here, change the schema in `src/lib/policies.ts` in the same commit, and the other way round.

## File names and slugs

The file name without `.md` is the slug, and the slug becomes the address `/policies/<slug>`. Use lowercase words joined by single hyphens: `remote-work.md`, `information-security.md`. The slug is never written in the front matter. Renaming a file changes its address, so update links that point at it.

## Writing a policy

Write for an employee who wants an answer quickly. Use plain, second-person sentences ("you can claim..."), concrete numbers and deadlines, and calm wording. Name the team to contact by its WorkBot team name in bold, such as **finance**, so readers know which team to pick when they open a request.

Structure the body the same way in every file, without an `# H1` (the title comes from the front matter):

1. One opening paragraph saying what the policy is for.
2. `## Who it applies to`
3. `## What the policy says`, as a bulleted list of rules.
4. A `## How to ...` section with numbered steps for the main task, such as `## How to claim`.
5. `## Who to ask`

Link to another policy with its bare slug, such as `[Expenses](expenses)`, so the link works from any `/policies/<slug>` page.

## Checking it loads

Run `pnpm test`. `src/lib/policies.test.ts` loads every file in this folder and checks the list of slugs, so a new or renamed policy needs that list updated too. A file with bad front matter fails with `Invalid policy file content/policies/<name>.md: ...` followed by each problem and its field. Run `pnpm format` afterwards, since Prettier also formats these files.
