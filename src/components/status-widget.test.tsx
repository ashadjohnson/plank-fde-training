import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { StatusWidget } from "@/components/status-widget";

test("StatusWidget shows the environment, commit and health link", () => {
  const html = renderToStaticMarkup(
    <StatusWidget environment="production" commit="a1b2c3d" />,
  );

  expect(html).toContain("Deployment status");
  expect(html).toContain("production");
  expect(html).toContain("a1b2c3d");
  expect(html).toContain('href="/api/health"');
});
