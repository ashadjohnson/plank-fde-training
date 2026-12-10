# WorkBot

WorkBot is a workflow automation app for operations, finance and support teams. It is built as part of Plank's [AI FDE Course](https://joinplank.com/ai-fde-course), and it grows a little each day of the course. Right now it is a small scaffold: a home page, a settings page that shows the current environment and commit, and a health endpoint.

## Stack

- Next.js (App Router) with TypeScript
- Tailwind CSS 4
- shadcn/ui components built on Base UI
- pnpm for packages, deployed to Vercel

## Getting started

```bash
pnpm install
pnpm dev
```

The app runs at http://localhost:3000. No environment variables are needed locally.

## Commands

| Command          | What it does                                                  |
| ---------------- | ------------------------------------------------------------- |
| `pnpm dev`       | Starts the dev server                                         |
| `pnpm build`     | Creates a production build                                    |
| `pnpm lint`      | Runs ESLint and fails on any warning                          |
| `pnpm format`    | Runs Prettier on the whole repo                               |
| `pnpm typecheck` | Runs `next typegen`, then `tsc --noEmit`                      |
| `pnpm check`     | Runs lint, a Prettier check, typecheck and build (same as CI) |

Running `pnpm check` before each commit usually catches whatever CI would.

## Routes

- `/` is the home page.
- `/settings` shows the environment and the short commit hash.
- `/api/health` returns `{ "status": "ok", "commit": "..." }`.

## Project layout

- `src/app/` holds routes, layouts and route handlers.
- `src/components/ui/` holds shadcn/ui components (generated with the CLI).
- `src/components/` holds components specific to the app.
- `src/lib/` holds shared helpers. `src/lib/config.ts` is the only module that reads `process.env`.

Conventions for contributors (and for coding agents) live in [AGENTS.md](AGENTS.md).

## Course notes

The original course template README, which explains how daily verification works, is kept in [docs/course-readme.md](docs/course-readme.md).

https://joinplank.com/forward-deployed-engineers
