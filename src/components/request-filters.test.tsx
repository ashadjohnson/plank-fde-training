import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { RequestFilterLinks } from "@/components/request-filters";

const hrefs = (html: string) =>
  [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));

test("with no filters, links to each team and each status, with All marked", () => {
  const html = renderToStaticMarkup(<RequestFilterLinks filters={{}} />);
  expect(hrefs(html)).toEqual([
    "/requests",
    "/requests?team=operations",
    "/requests?team=finance",
    "/requests?team=support",
    "/requests",
    "/requests?status=open",
    "/requests?status=in_progress",
    "/requests?status=done",
  ]);
  expect(html.match(/aria-current="page"/g)).toHaveLength(2);
  expect(html).toContain("In progress");
});

test("each link keeps the other filter, and the current ones are marked", () => {
  const html = renderToStaticMarkup(
    <RequestFilterLinks filters={{ team: "finance", status: "done" }} />,
  );
  expect(hrefs(html)).toEqual([
    "/requests?status=done",
    "/requests?team=operations&status=done",
    "/requests?team=finance&status=done",
    "/requests?team=support&status=done",
    "/requests?team=finance",
    "/requests?team=finance&status=open",
    "/requests?team=finance&status=in_progress",
    "/requests?team=finance&status=done",
  ]);
  expect(html).toMatch(/aria-current="page"[^>]*>Finance</);
  expect(html).toMatch(/aria-current="page"[^>]*>Done</);
  expect(html.match(/aria-current="page"/g)).toHaveLength(2);
});
