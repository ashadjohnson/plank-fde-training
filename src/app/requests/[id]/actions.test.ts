import { beforeEach, describe, expect, test, vi } from "vitest";

import { createRequest, getRequest } from "@/lib/requests";

import { changeStatus } from "./actions";

const { refresh, revalidatePath } = vi.hoisted(() => ({
  refresh: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock("next/cache", () => ({ refresh, revalidatePath }));

function form(status?: string) {
  const data = new FormData();
  if (status !== undefined) data.set("status", status);
  return data;
}

beforeEach(() => {
  delete (globalThis as Record<string, unknown>).__workbotRequests;
  refresh.mockClear();
  revalidatePath.mockClear();
});

describe("changeStatus", () => {
  test("saves the new status and refreshes every page that shows it", async () => {
    const { id } = createRequest({ title: "t", team: "support" });
    expect(await changeStatus(id, {}, form("done"))).toEqual({});
    expect(getRequest(id)?.status).toBe("done");
    expect(refresh).toHaveBeenCalledOnce();
    expect(revalidatePath.mock.calls.map(([p]) => p)).toEqual([
      "/requests",
      "/admin",
    ]);
  });

  test.each([
    ["an unknown status", form("closed")],
    ["no status", form()],
  ])("returns an error for %s and keeps the old one", async (_name, data) => {
    const { id } = createRequest({ title: "t", team: "support" });
    expect(await changeStatus(id, {}, data)).toEqual({
      error: "Pick a status from the list.",
    });
    expect(getRequest(id)?.status).toBe("open");
    expect(refresh).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  test("returns an error for an unknown id", async () => {
    expect(await changeStatus("missing", {}, form("done"))).toEqual({
      error: "This request no longer exists.",
    });
  });
});
