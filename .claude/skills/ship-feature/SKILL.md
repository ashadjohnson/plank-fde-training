---
name: ship-feature
description: Take a feature from branch to merge. Creates a branch, builds the feature, runs pnpm check, opens a PR with gh, waits for the user to run /codex:review, checks the preview deployment, then merges after confirmation. Use when the user asks to ship, build and merge, or run the feature workflow.
argument-hint: [branch-name] [short feature description]
---

# Ship a feature

Follow these steps in order. Stop and report if a step fails. Do not skip ahead.

## 1. Branch

- Run `git status` first. If there are uncommitted changes that are unrelated to the feature, ask the user what to do with them.
- If no feature description was given (the arguments are empty), ask the user to describe the feature before doing anything else, and wait for the answer.
- If the current branch is `main`, or the user did not say to reuse the current branch, run `git switch -c <branch-name>`. Use the first argument as the name if one was given. Otherwise derive a short kebab-case name from the feature description, with a type prefix (for example `feat/export-csv`), and tell the user the name you chose.

## 2. Build

- Implement the feature in small commits. Keep the diff focused on what was asked.
- Do not commit `.env*` files, credentials, or anything under `.claude/settings.local.json`.

## 3. Check

- Run `pnpm check`. In this repo it runs lint, `prettier --check`, typecheck and build.
- If it fails, fix the cause and run it again. Do not disable rules or skip checks to get a green result.
- Only continue when `pnpm check` passes. Say so with the actual result.

## 4. Open the pull request

- Commit any remaining changes. Commit messages end with the attribution line from the session instructions.
- Push the branch with `git push -u origin <branch-name>`.
- Run `gh pr create --fill`. If `--fill` produces a weak title or body, edit it with `gh pr edit`.
- Print the PR URL for the user.

## 5. Codex review (the user runs this step)

- `/codex:review` is a slash command with model invocation disabled, so Claude cannot start it. Ask the user to type `/codex:review` (optionally with `--base main`), then wait.
- When the user pastes or reports the findings, check each one against the code before acting. Some findings might be wrong or out of scope.
- Fix the findings that hold up, re-run `pnpm check`, push, and note which findings were skipped and why.

## 6. Preview deployment

- Find the preview URL from the PR checks: `gh pr checks` and `gh pr view --comments`. If the Vercel MCP tools are available, `get_deployment` or `list_deployments` can confirm the state.
- Confirm the deployment status is ready, then open the preview and exercise the changed behavior. If it is behind Vercel protection, use the `vercel:access-protected-vercel-deployment` skill.
- If the deployment failed, read the build logs, fix the cause, push, and repeat from step 3.

## 7. Merge

- Merging is hard to reverse and visible to others, so ask first. Confirm that checks are green, the Codex findings are handled, and the preview works. Then ask in a paragraph of its own: "Merge PR #<number> into main with `gh pr merge --merge`?"
- Only after the user says yes, run `gh pr merge --merge`.
- Afterward run `git switch main && git pull` and report the merge result. Delete the local branch with `git branch -d <branch-name>` if the user wants it.

## Notes

- If `gh` is not authenticated, tell the user to run `gh auth login` rather than working around it.
- Never force-push, and never merge with failing checks unless the user explicitly says to.
