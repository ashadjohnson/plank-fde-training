import { PriorityBadge, StatusBadge } from "@/components/request-badges";
import { Badge } from "@/components/ui/badge";
import type { WorkRequest } from "@/lib/requests";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export function RequestDetail({ request }: { request: WorkRequest }) {
  return (
    <article className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">{request.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="capitalize">
            {request.team}
          </Badge>
          <PriorityBadge priority={request.priority} />
          <StatusBadge status={request.status} />
        </div>
      </div>
      <section className="flex flex-col gap-2">
        <h2 className="text-sm text-muted-foreground">Details</h2>
        {request.details ? (
          <p className="max-w-prose whitespace-pre-wrap">{request.details}</p>
        ) : (
          <p className="text-muted-foreground">No details given.</p>
        )}
      </section>
      <p className="text-sm text-muted-foreground">
        Created {dateFormat.format(new Date(request.createdAt))} UTC
      </p>
    </article>
  );
}
