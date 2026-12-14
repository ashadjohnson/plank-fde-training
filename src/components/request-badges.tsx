import { Badge } from "@/components/ui/badge";
import type { Priority, Status } from "@/lib/requests";

const priorityVariant = {
  low: "outline",
  medium: "secondary",
  high: "destructive",
} as const satisfies Record<Priority, string>;

const statusVariant = {
  open: "default",
  in_progress: "secondary",
  done: "outline",
} as const satisfies Record<Status, string>;

export const priorityLabel: Record<Priority, string> = {
  low: "Low",
  medium: "Normal",
  high: "High",
};

export const statusLabel: Record<Status, string> = {
  open: "Open",
  in_progress: "In progress",
  done: "Done",
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <Badge variant={priorityVariant[priority]}>{priorityLabel[priority]}</Badge>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  return <Badge variant={statusVariant[status]}>{statusLabel[status]}</Badge>;
}
