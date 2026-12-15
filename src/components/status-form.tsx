"use client";

import { useActionState } from "react";

import { changeStatus } from "@/app/requests/[id]/actions";
import { statusLabel } from "@/components/request-badges";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { statuses, type Status } from "@/lib/requests";

export function StatusForm({ id, status }: { id: string; status: Status }) {
  const [state, action, pending] = useActionState(
    changeStatus.bind(null, id),
    {},
  );

  return (
    <form action={action} className="flex flex-col gap-2">
      <Label htmlFor="status">Status</Label>
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          id="status"
          name="status"
          defaultValue={status}
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "status-error" : undefined}
        >
          {statuses.map((s) => (
            <NativeSelectOption key={s} value={s}>
              {statusLabel[s]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Saving…" : "Update status"}
        </Button>
      </div>
      {state.error && (
        <p id="status-error" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
