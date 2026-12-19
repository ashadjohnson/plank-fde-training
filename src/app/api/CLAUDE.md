# API routes

These rules apply to every route handler under `src/app/api/`. To scaffold a new route, use the `api-route` skill in `.claude/skills/api-route/`.

## A route is a folder of three files

Each route is a folder whose path is the URL, so `src/app/api/requests/[id]/` serves `/api/requests/<id>`. The folder holds:

- `route.ts`: one named export per HTTP method (`GET`, `POST`, `PATCH`, ...). It has no default export and no other exports that Next.js would treat as a handler.
- `types.ts`: the Zod schemas for each method's request and response, each exported with its inferred type next to it (`createRequestBody`, `CreateRequestResponse`).
- `route.test.ts`: Vitest tests that call the handlers directly with `new Request(...)`. Write one test per method with valid input, plus at least one invalid-input test that checks for a 400 and that `issues` points at the bad field.

A nested route can import from its parent's `types.ts` instead of keeping its own copy, as `requests/[id]/` does.

`health/` and `settings/export/` came before this convention and have only `route.ts`. Bring them in line when you touch them.

## The schemas are the contract

`types.ts` is the API's contract with its callers. The handler has to agree with it:

- Validate every input (JSON body, query parameters) with `safeParse` against the request schema, never with `parse`, so bad input returns a 400 instead of throwing a 500.
- Read JSON bodies with `request.json().catch(() => undefined)`, so a body that isn't JSON still reaches Zod and gets a 400.
- Type every success body with its inferred response type (`const body: ListRequestsResponse = ...`), so TypeScript flags a mismatch.
- Tests check response bodies by parsing them with the response schema.
- To change what a route accepts or returns, change `types.ts` first and treat it as a change to the API.

When a schema describes a domain object that already exists in `src/lib`, reuse that object's schema or enums rather than defining a second one. For example, `requests/types.ts` reuses `requestInput` and `statuses` from `@/lib/requests`.

## Status codes

Use only these unless the ticket asks for something else:

- `200`: success, including reads and updates. This is the default for `Response.json(body)`.
- `201`: a `POST` that created a resource. Return the created resource in the body.
- `400`: the input failed validation. The body is `{ error: "Invalid request", issues: error.issues }`, built by a shared `badRequest` helper in the route file.
- `404`: the resource in the path doesn't exist. The body is `{ error: "Not found" }`.

Don't return a 500 on purpose. A 500 should only come from an unexpected throw.

## Handlers hold no logic

A handler only parses the request, validates it, calls a function from `src/lib/`, and turns the result into a `Response`. Business rules, storage, filtering and formatting all belong in `src/lib/`, where they get their own tests and the UI can reuse them.

- Import project code through `@/` (`@/lib/requests`, `@/lib/config`).
- Use the web `Response` API (`Response.json(...)`), not `NextResponse`.
- Never read `process.env` here. Import values from `@/lib/config`.
- If a handler needs something that `src/lib` doesn't provide yet, add the function there first and then call it.

`settings/export/route.ts` still builds its CSV inside the handler. Move that into `src/lib` the next time you change it.
