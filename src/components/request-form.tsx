"use client";

import { useActionState } from "react";

import { submitRequest } from "@/app/requests/new/actions";
import { priorityLabel } from "@/components/request-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { emptyRequestFormState } from "@/lib/request-form";
import { priorities, teams } from "@/lib/requests";

function FieldError({ id, messages }: { id: string; messages?: string[] }) {
  if (!messages?.length) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {messages[0]}
    </p>
  );
}

export function RequestForm() {
  const [state, action, pending] = useActionState(
    submitRequest,
    emptyRequestFormState,
  );
  const { errors, values } = state;

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          name="title"
          maxLength={200}
          defaultValue={values.title}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? "title-error" : undefined}
        />
        <FieldError id="title-error" messages={errors.title} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="details">Details</Label>
        <Textarea
          id="details"
          name="details"
          maxLength={2000}
          defaultValue={values.details}
          aria-invalid={errors.details ? true : undefined}
          aria-describedby={errors.details ? "details-error" : undefined}
        />
        <FieldError id="details-error" messages={errors.details} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="team">Team</Label>
          <NativeSelect
            id="team"
            name="team"
            className="w-full"
            defaultValue={values.team ?? teams[0]}
            aria-invalid={errors.team ? true : undefined}
            aria-describedby={errors.team ? "team-error" : undefined}
          >
            {teams.map((team) => (
              <NativeSelectOption key={team} value={team}>
                {team}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldError id="team-error" messages={errors.team} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="priority">Priority</Label>
          <NativeSelect
            id="priority"
            name="priority"
            className="w-full"
            defaultValue={values.priority ?? "medium"}
            aria-invalid={errors.priority ? true : undefined}
            aria-describedby={errors.priority ? "priority-error" : undefined}
          >
            {priorities.map((priority) => (
              <NativeSelectOption key={priority} value={priority}>
                {priorityLabel[priority].toLowerCase()}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <FieldError id="priority-error" messages={errors.priority} />
        </div>
      </div>
      <Button type="submit" className="self-start" disabled={pending}>
        {pending ? "Submitting…" : "Submit request"}
      </Button>
    </form>
  );
}
