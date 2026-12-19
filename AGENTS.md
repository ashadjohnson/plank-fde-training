# WorkBot

WorkBot is a workflow automation app for operations, finance and support teams. It is a Next.js App Router project (TypeScript, Tailwind CSS 4, shadcn/ui built on Base UI) that deploys to Vercel.

## Commands

Use pnpm.

- `pnpm dev` starts the dev server.
- `pnpm build` creates a production build.
- `pnpm lint` runs ESLint and fails on any warning.
- `pnpm format` runs Prettier on the whole repo.
- `pnpm typecheck` runs `next typegen` and then `tsc --noEmit`.
- `pnpm check` runs lint, a Prettier check, typecheck and build. Run it before every commit; CI runs the same command.
- `pnpm dlx shadcn@latest add <component>` adds a UI component to `src/components/ui/`.

## Conventions

Every change should follow these.

### Where files go

- Routes, layouts and route handlers live in `src/app/`.
- shadcn/ui components live in `src/components/ui/`. Generate them with the CLI and avoid putting app-specific logic in them.
- Components specific to the app live in `src/components/`.
- Helpers and shared modules live in `src/lib/`. Hooks live in `src/hooks/`.
- Import with the `@/` alias (it maps to `src/`) rather than long relative paths.

### Server Components by default

A Server Component renders on the server and sends no JavaScript to the browser. Every component is one unless it opts out, so keep it that way where possible.

- Add `"use client"` only when a component needs state, effects, event handlers or browser APIs.
- Keep client components small and push them to the leaves of the tree, so the parent pages stay on the server.
- Fetch data in Server Components rather than in client-side effects.

### Environment variables

Exactly one module, `src/lib/config.ts`, reads `process.env`. Everything else imports values from that module.

- Add new variables to `config.ts` and use the exported value elsewhere.
- Never read `process.env` in components, route handlers or other lib files.
- Never expose a secret to client code. Only `NEXT_PUBLIC_` variables reach the browser.

### Other

- Format with Prettier and keep ESLint warnings at zero.
- Company policies are Markdown files in `content/policies/`; `content/policies/CLAUDE.md` lists the front matter fields and explains how to name, write and test-load a policy.
- Next.js in this repo differs from older versions, so read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code.
- Claude Code tooling lives in `.claude/`: the skills `component`, `api-route`, `pre-deploy`, `ship-feature`, `pr-review` and `voice` in `.claude/skills/`; the reviewer agents `bug-hunter`, `performance-reviewer` and `security-reviewer` in `.claude/agents/`, which `pr-review` runs in parallel; and the hook script `.claude/hooks/edact-secrets.sh`, a PreToolUse script that swaps `sk_live_` keys in Bash commands for `REDACTED` and asks for approval, but is not yet registered in `.claude/settings.json` or marked executable. Two hooks are registered in `.claude/settings.json`: a PostToolUse hook that runs Prettier on each file after an Edit or Write, and `.claude/hooks/review-before-pr.sh`, a PreToolUse hook that runs `codex review --base main` before `gh pr create` and blocks the first attempt per commit with the findings (a second attempt on the same commit goes through).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
