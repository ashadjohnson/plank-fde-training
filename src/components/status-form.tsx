"use client";

import { useActionState } from "react";

import { changeStatus } from "@/app/requests/[id]/actions";
import { statusLabel } from "@/components/request-badges";
import { Button } from "@/components/ui/button";
import { statuses, type Status } from "@/lib/requests";

/** The statuses a request can move to: every status but its current one. */
export function nextStatuses(current: Status): Status[] {
  return statuses.filter((s) => s !== current);
}

export function StatusForm({ id, status }: { id: string; status: Status }) {
  const [state, action, pending] = useActionState(
    changeStatus.bind(null, id),
    {},
  );

  return (
    <form action={action} className="flex flex-col gap-2">
      <h2 className="text-sm text-muted-foreground">Change status</h2>
      <div className="flex flex-wrap gap-2">
        {/* The clicked button's name and value are sent with the form. */}
        {nextStatuses(status).map((s) => (
          <Button
            key={s}
            type="submit"
            name="status"
            value={s}
            variant="outline"
            disabled={pending}
          >
            Mark as {statusLabel[s].toLowerCase()}
          </Button>
        ))}
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
