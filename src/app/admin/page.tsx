import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { statusLabel } from "@/components/request-badges";
import { RequestTable } from "@/components/request-table";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { countByStatus, listRequests, statuses } from "@/lib/requests";

export const metadata: Metadata = {
  title: "Admin",
};

const LATEST = 5;

async function Overview() {
  // The list lives in memory, so read it per request rather than at build time.
  await connection();
  const counts = countByStatus();
  const latest = listRequests().slice(0, LATEST);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        {statuses.map((status) => (
          <Card key={status}>
            <CardHeader className="text-sm text-muted-foreground">
              {statusLabel[status]}
            </CardHeader>
            <CardContent className="text-3xl font-medium tabular-nums">
              {counts[status]}
            </CardContent>
          </Card>
        ))}
      </div>
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm text-muted-foreground">Latest requests</h2>
          <Link
            href="/requests"
            className="text-sm underline-offset-4 hover:underline"
          >
            All requests
          </Link>
        </div>
        <RequestTable requests={latest} />
      </section>
    </>
  );
}

export default function AdminOverviewPage() {
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-2xl font-semibold">Overview</h1>
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">Loading…</p>}
      >
        <Overview />
      </Suspense>
    </div>
  );
}
