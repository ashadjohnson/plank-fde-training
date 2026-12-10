---
name: pre-deploy
description: Pre-deploy gate for this project. Runs the typecheck, the tests, a console.log scan of src/, and an env check of .env.example against .env.local, then reports a pass or fail table and a verdict. Use when the user runs /pre-deploy or asks whether the project is ready to deploy.
allowed-tools: Bash(pnpm typecheck:*), Bash(pnpm test:*), Bash(grep:*), Bash(node:*)
---

# Pre-deploy check

## Typecheck

!`pnpm typecheck 2>&1; echo "exit code: $?"`

## Tests

!`pnpm test 2>&1; echo "exit code: $?"`

## console.log under src/

!`grep -rn "console\.log" src || echo "No console.log found under src/"`

## Env variables

!`node -e 'const fs=require("fs");try{process.loadEnvFile(".env.local")}catch{console.log("note: .env.local not found")}if(!fs.existsSync(".env.example")){console.log("FAIL: .env.example not found");process.exit(0)}const names=[...fs.readFileSync(".env.example","utf8").matchAll(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/gm)].map(m=>m[1]);const missing=names.filter(n=>!process.env[n]);console.log("checked "+names.length+" names from .env.example");console.log(missing.length?"missing: "+missing.join(", "):"missing: none")'`

## Instructions

Use only the output above. Do not run any other commands.

Reply with a table and a verdict, and nothing else.

The table has three columns: Check, Result (PASS or FAIL), and Detail (one short line).

- Typecheck: PASS only if the output ends with "exit code: 0" and shows no TypeScript errors. FAIL otherwise, naming the first error's file and line, or the failing step (for example `next typegen`) when there is no TypeScript error.
- Tests: PASS only if the output ends with "exit code: 0" and every test passed. FAIL otherwise, naming the failing test files or tests, or the error when no test ran.
- console.log: PASS if the output says none were found. FAIL otherwise, listing the file:line of each match.
- Env variables: PASS if the output says "missing: none". FAIL if names are missing (list them) or if .env.example was not found.

After the table, write one line: "Verdict: READY TO DEPLOY" if every row passed, or "Verdict: NOT READY" followed by the failing checks.
