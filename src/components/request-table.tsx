import Link from "next/link";

import { PriorityBadge, StatusBadge } from "@/components/request-badges";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { WorkRequest } from "@/lib/requests";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

/** The requests in a table, in the order given, or an empty state. */
export function RequestTable({ requests }: { requests: WorkRequest[] }) {
  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
        <p className="font-medium">No requests yet</p>
        <p className="text-sm text-muted-foreground">
          New requests from operations, finance and support show up here.
        </p>
        <Link href="/requests/new" className={buttonVariants()}>
          Create the first request
        </Link>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Title</TableHead>
          <TableHead>Team</TableHead>
          <TableHead>Priority</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Created (UTC)</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {requests.map((r) => (
          <TableRow key={r.id}>
            <TableCell className="font-medium">{r.title}</TableCell>
            <TableCell className="capitalize">{r.team}</TableCell>
            <TableCell>
              <PriorityBadge priority={r.priority} />
            </TableCell>
            <TableCell>
              <StatusBadge status={r.status} />
            </TableCell>
            <TableCell className="text-right text-muted-foreground">
              {dateFormat.format(new Date(r.createdAt))}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
