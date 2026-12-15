import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";

import { nextStatuses, StatusForm } from "@/components/status-form";

vi.mock("@/app/requests/[id]/actions", () => ({
  changeStatus: async () => ({}),
}));

test("offers every status but the current one", () => {
  expect(nextStatuses("open")).toEqual(["in_progress", "done"]);
  expect(nextStatuses("in_progress")).toEqual(["open", "done"]);
  expect(nextStatuses("done")).toEqual(["open", "in_progress"]);
});

test("renders one submit button per status the request can move to", () => {
  const html = renderToStaticMarkup(<StatusForm id="1" status="open" />);
  expect(html).toContain(">Mark as in progress<");
  expect(html).toContain(">Mark as done<");
  expect(html).not.toContain(">Mark as open<");
  expect(html.match(/name="status"/g)).toHaveLength(2);
  expect(html).toContain('value="in_progress"');
  expect(html).toContain('value="done"');
});
