---
name: api-route
description: Create a Next.js API route in src/app/api/<name>/ as three files - types.ts with Zod request and response schemas, route.ts with one handler per HTTP method that answers 400 with the validation issues on bad input, and route.test.ts with one test per method plus one invalid-input test. Use when the user runs /api-route or asks to scaffold an API endpoint.
argument-hint: <name> [methods, e.g. GET POST]
---

# Create an API route

The first argument is the route name. It becomes the folder under `src/app/api/`, so `widgets` gives `/api/widgets` and `settings/profile` gives `/api/settings/profile`. The remaining arguments are HTTP methods, separated by spaces or commas, in any case.

## 1. Check the inputs

- If no name was given, ask for one and wait.
- Use kebab-case for each path segment. Convert other casing and tell the user the name you used.
- If no methods were given, use `GET` and say so.
- Accept only `GET`, `POST`, `PUT`, `PATCH` and `DELETE`. Ask about anything else.
- If any of `src/app/api/<name>/types.ts`, `route.ts` or `route.test.ts` already exists, stop and ask. Do not overwrite.
- If the user did not say what the route accepts and returns, ask before writing schemas. Do not invent fields beyond a placeholder the user has agreed to.
- Dynamic segments such as `[id]` are out of scope for this skill. If the name contains one, say so and ask how to proceed.

## 2. Make sure Zod is installed

- Check `package.json` for `zod` in `dependencies`.
- If it is missing, run `pnpm add zod` (a runtime dependency, not `-D`) and tell the user it was added.
- This skill targets Zod 4. Use Zod 4 APIs: top-level string formats such as `z.email()` and `z.url()` instead of the deprecated `z.string().email()`, and `error.issues` for the list of problems.

## 3. Read the existing routes

Read `src/app/api/health/route.ts` and `src/app/api/settings/export/route.ts`. Match them where they apply:

- Handlers are named exports per method (`export function GET()`), with no default export.
- Responses use the web `Response` API (`Response.json(...)`), not `NextResponse`.
- Project code is imported through `@/`, for example `@/lib/config`.

## 4. Write `types.ts`

- One request schema per method that takes input:
  - `GET` and `DELETE` validate query parameters. Use `z.coerce.number()` and similar for non-string values, because query values always arrive as strings.
  - `POST`, `PUT` and `PATCH` validate the JSON body.
- One response schema per method.
- Name schemas in camelCase after the action, and export the inferred type beside each one in PascalCase:

```ts
import { z } from "zod";

export const createWidgetRequest = z.object({
  name: z.string().trim().min(1),
});
export type CreateWidgetRequest = z.infer<typeof createWidgetRequest>;

export const createWidgetResponse = z.object({
  id: z.string(),
  name: z.string(),
});
export type CreateWidgetResponse = z.infer<typeof createWidgetResponse>;
```

## 5. Write `route.ts`

- Export one function per requested method and nothing else that Next.js would treat as a handler.
- Validate with `safeParse`, never `parse`, so bad input returns a 400 instead of throwing a 500.
- Share one `badRequest` helper that returns the Zod issues.
- For body methods, read JSON with `.catch(() => undefined)` so a body that is not JSON reaches Zod and gets a 400.
- Type each success body with its inferred response type so TypeScript catches a mismatch with the schema.
- Return 201 for a `POST` that creates something, and 200 otherwise unless the user says differently.

```ts
import type { z } from "zod";

import {
  createWidgetRequest,
  listWidgetsQuery,
  type CreateWidgetResponse,
  type ListWidgetsResponse,
} from "./types";

function badRequest(error: z.ZodError) {
  return Response.json(
    { error: "Invalid request", issues: error.issues },
    { status: 400 },
  );
}

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = listWidgetsQuery.safeParse(Object.fromEntries(searchParams));
  if (!parsed.success) return badRequest(parsed.error);

  const body: ListWidgetsResponse = { widgets: [] };
  return Response.json(body);
}

export async function POST(request: Request) {
  const json: unknown = await request.json().catch(() => undefined);
  const parsed = createWidgetRequest.safeParse(json);
  if (!parsed.success) return badRequest(parsed.error);

  const body: CreateWidgetResponse = {
    id: crypto.randomUUID(),
    name: parsed.data.name,
  };
  return Response.json(body, { status: 201 });
}
```

If the route needs storage or another service that does not exist yet, return a clearly marked placeholder and tell the user. Do not build a data layer as part of this skill.

## 6. Write `route.test.ts`

- Import the handlers from `./route` and the schemas from `./types`, then call the handlers directly with a `new Request(...)`. No server is started.
- Write exactly one test per method with valid input. Check the status code, and check the body by parsing it with the method's response schema.
- Write one more test that sends invalid input to a method that validates input. Prefer a body method if there is one. Check for status 400 and that `issues` points at the bad field.

```ts
import { describe, expect, test } from "vitest";

import { POST } from "./route";
import { createWidgetResponse } from "./types";

const url = "http://localhost/api/widgets";

describe("/api/widgets", () => {
  test("POST creates a widget", async () => {
    const res = await POST(
      new Request(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Gear" }),
      }),
    );
    expect(res.status).toBe(201);
    expect(createWidgetResponse.parse(await res.json()).name).toBe("Gear");
  });

  test("rejects invalid input with 400 and the issues", async () => {
    const res = await POST(
      new Request(url, { method: "POST", body: JSON.stringify({ name: "" }) }),
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.issues[0].path).toEqual(["name"]);
  });
});
```

## 7. Verify

Run these and report the actual results:

- `pnpm test`
- `pnpm lint`
- `pnpm typecheck`
- `pnpm exec prettier --check src/app/api/<name>`. If it fails, run `pnpm exec prettier --write src/app/api/<name>` and check again.

Check only the new folder with Prettier, because other files in the working tree may have unrelated formatting changes. Do not commit. End by listing the three files, the methods created, and the test result.
