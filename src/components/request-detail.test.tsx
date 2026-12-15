import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { RequestDetail } from "@/components/request-detail";
import type { WorkRequest } from "@/lib/requests";

const request: WorkRequest = {
  id: "1",
  title: "Badge printer out of labels",
  details: "Front desk printer.\nNeeds a new roll.",
  team: "operations",
  priority: "high",
  status: "in_progress",
  createdAt: "2026-12-14T10:00:00.000Z",
};

test("shows the full request with team, priority and status badges", () => {
  const html = renderToStaticMarkup(<RequestDetail request={request} />);
  expect(html).toContain("Badge printer out of labels");
  expect(html).toContain("Front desk printer.\nNeeds a new roll.");
  expect(html).toContain(">operations<");
  expect(html).toContain(">High<");
  expect(html).toContain(">In progress<");
  expect(html).toContain("Dec 14, 2026");
});

test("says so when there are no details", () => {
  const html = renderToStaticMarkup(
    <RequestDetail request={{ ...request, details: "" }} />,
  );
  expect(html).toContain("No details given.");
});
