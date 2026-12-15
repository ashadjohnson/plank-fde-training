"use server";

import { refresh, revalidatePath } from "next/cache";

import { statusInput, updateRequestStatus } from "@/lib/requests";

/** What the status form's Server Action returns. */
export type StatusFormState = { error?: string };

/** Sets a request's status, or returns why it could not. */
export async function changeStatus(
  id: string,
  _prev: StatusFormState,
  formData: FormData,
): Promise<StatusFormState> {
  const parsed = statusInput.safeParse(formData.get("status"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!updateRequestStatus(id, parsed.data)) {
    return { error: "This request no longer exists." };
  }
  // Rerender this detail page, and drop cached copies of the other pages
  // that show the status.
  refresh();
  revalidatePath("/requests");
  revalidatePath("/admin");
  return {};
}
