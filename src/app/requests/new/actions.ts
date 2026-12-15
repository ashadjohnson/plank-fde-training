"use server";

import { redirect } from "next/navigation";

import { parseRequestForm, type RequestFormState } from "@/lib/request-form";
import { createRequest } from "@/lib/requests";

/** Creates a request and goes to the list, or returns the field errors. */
export async function submitRequest(
  _prev: RequestFormState,
  formData: FormData,
): Promise<RequestFormState> {
  const result = parseRequestForm(formData);
  if (!result.ok) return { errors: result.errors, values: result.values };
  createRequest(result.data);
  redirect("/requests");
}
