import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { AdminNav } from "@/components/admin-nav";

test("AdminNav links to the overview and settings", () => {
  const html = renderToStaticMarkup(<AdminNav />);
  expect(html).toContain('aria-label="Admin"');
  expect(html).toMatch(/href="\/admin"[^>]*>Overview</);
  expect(html).toMatch(/href="\/admin\/settings"[^>]*>Settings</);
});
