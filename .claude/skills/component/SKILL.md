---
name: component
description: Create a new React component in src/components/<kebab-name>.tsx, built from the project's shadcn primitives, with a matching src/components/<kebab-name>.test.tsx beside it. Follows site-header.tsx and site-header.test.tsx as the pattern. Use when the user runs /component or asks to scaffold a new component.
argument-hint: <ComponentName> [what it should render]
---

# Create a component

The first argument is the component name in PascalCase, for example `PricingCard`. Anything after it describes what the component should render.

## 1. Check the inputs

- If no name was given, ask for one and wait.
- If the name is not PascalCase, convert it (for example `pricing card` becomes `PricingCard`) and tell the user the name you used.
- Derive the file name in kebab-case: `PricingCard` becomes `pricing-card`, `SiteHeader` becomes `site-header`. Treat runs of capitals as one word, so `APIStatus` becomes `api-status`.
- If `src/components/<kebab-name>.tsx` or `src/components/<kebab-name>.test.tsx` already exists, stop and ask. Do not overwrite.
- If no description was given, ask what the component should show and wait for the answer.

## 2. Read the pattern

Read these two files before writing anything, and match their conventions:

- `src/components/site-header.tsx`
- `src/components/site-header.test.tsx`

`src/components/footer.tsx` follows the same conventions and is a second example.

The conventions they show:

- A named export (`export function SiteHeader()`), no default export.
- Imports use the `@/` alias for project code and `next/link` for internal links.
- Tailwind classes inline. Layout width uses `mx-auto max-w-3xl` like the rest of the site.
- A server component. Add `"use client"` only when the component needs state, effects or event handlers, and say why.

## 3. Write the component

- Create `src/components/<kebab-name>.tsx`.
- Build it from the shadcn primitives in `src/components/ui/`, imported by path, for example `import { Button, buttonVariants } from "@/components/ui/button"`. List that folder first to see which primitives are installed.
- Use `buttonVariants` on a `Link` for navigation styled as a button, as `src/app/page.tsx` does. Use `Button` for actions.
- If the component needs a primitive that is not installed, tell the user which one and ask before running `pnpm dlx shadcn@latest add <primitive>`. Adding one changes `src/components/ui/` and can reformat files there.
- Do not edit files in `src/components/ui/` to make the new component work.

## 4. Write the test

- Create `src/components/<kebab-name>.test.tsx` beside the component.
- Match `site-header.test.tsx`: render with `renderToStaticMarkup` from `react-dom/server`, import `expect` and `test` from `vitest`, and import the component through `@/components/<kebab-name>`.
- Assert on the markup with `toContain`: the visible text, every `href`, and any other attribute the component exists to provide. Assert what a reader would notice was broken, not class names.
- If the component takes props, test at least one realistic set of props and check they appear in the output.

## 5. No barrel file

This project imports components by path and has no `index.ts` barrel files. Do not create one and do not add an export to one. Callers import from `@/components/<kebab-name>`.

## 6. Verify

Run these and report the actual results:

- `pnpm test`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm exec prettier --check src/components/<kebab-name>.tsx src/components/<kebab-name>.test.tsx`. If it fails, run `pnpm exec prettier --write` on those two files only.

Check only the new files with Prettier. Other files in the working tree may have unrelated formatting changes, and those are not this skill's to fix.

Do not wire the component into a page unless the user asked for that. Do not commit. End by naming the two files created and the test result.
