import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { Notice } from "@/components/notice";

test("Notice shows its title and message as a status", () => {
  const html = renderToStaticMarkup(
    <Notice
      title="Scheduled maintenance"
      message="WorkBot will be down Sunday at 2am."
    />,
  );

  expect(html).toContain("Scheduled maintenance");
  expect(html).toContain("WorkBot will be down Sunday at 2am.");
  expect(html).toContain('role="status"');
});
