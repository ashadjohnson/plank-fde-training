import { z } from "zod";

import { requestInput, type RequestFields } from "@/lib/requests";

export type RequestFormField = "title" | "details" | "team" | "priority";

/** What the intake form's Server Action returns when the input is invalid. */
export type RequestFormState = {
  errors: Partial<Record<RequestFormField, string[]>>;
  values: Partial<Record<RequestFormField, string>>;
};

export const emptyRequestFormState: RequestFormState = {
  errors: {},
  values: {},
};

function text(formData: FormData, name: RequestFormField) {
  const value = formData.get(name);
  return typeof value === "string" ? value : undefined;
}

/** Reads the intake form with the request schema. */
export function parseRequestForm(
  formData: FormData,
): { ok: true; data: RequestFields } | ({ ok: false } & RequestFormState) {
  const values = {
    title: text(formData, "title"),
    details: text(formData, "details"),
    team: text(formData, "team"),
    priority: text(formData, "priority"),
  };
  const result = requestInput.safeParse(values);
  if (result.success) return { ok: true, data: result.data };
  return {
    ok: false,
    errors: z.flattenError(result.error).fieldErrors,
    values,
  };
}
