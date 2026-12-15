import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { RequestTable } from "@/components/request-table";
import type { WorkRequest } from "@/lib/requests";

const request = (over: Partial<WorkRequest>): WorkRequest => ({
  id: "1",
  title: "Laptop refresh",
  details: "",
  team: "operations",
  priority: "high",
  status: "in_progress",
  createdAt: "2026-12-14T10:00:00.000Z",
  ...over,
});

test("shows an empty state with a link to the form when there are no requests", () => {
  const html = renderToStaticMarkup(<RequestTable requests={[]} />);
  expect(html).toContain("No requests yet");
  expect(html).toContain('href="/requests/new"');
  expect(html).not.toContain("<table");
});

test("shows one row per request, in the order given, with badges", () => {
  const html = renderToStaticMarkup(
    <RequestTable
      requests={[
        request({ id: "2", title: "Second" }),
        request({ id: "1", title: "First", priority: "low", status: "open" }),
      ]}
    />,
  );
  expect(html.indexOf("Second")).toBeLessThan(html.indexOf("First"));
  expect(html).toContain("In progress");
  expect(html).toContain("Open");
  expect(html).toContain(">High<");
  expect(html).toContain('href="/requests/2"');
  expect(html).toContain('href="/requests/1"');
  expect(html).toContain(">Low<");
});
