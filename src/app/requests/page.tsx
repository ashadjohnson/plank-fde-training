import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { RequestFilterLinks } from "@/components/request-filters";
import { RequestTable } from "@/components/request-table";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import {
  filterHref,
  filterRequests,
  parseFilters,
} from "@/lib/request-filters";
import { listRequests } from "@/lib/requests";

export const metadata: Metadata = {
  title: "Requests",
};

async function Requests({
  searchParams,
}: {
  searchParams: PageProps<"/requests">["searchParams"];
}) {
  // The list lives in memory, so read it per request rather than at build time.
  await connection();
  const filters = parseFilters(await searchParams);
  const all = listRequests();
  const shown = filterRequests(all, filters);

  return (
    <>
      {all.length > 0 && <RequestFilterLinks filters={filters} />}
      {all.length > 0 && shown.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">No requests match these filters</p>
          <Link href={filterHref({})} className={buttonVariants()}>
            Show all requests
          </Link>
        </div>
      ) : (
        <RequestTable requests={shown} />
      )}
    </>
  );
}

export default function RequestsPage({ searchParams }: PageProps<"/requests">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">Requests</h1>
            <p className="text-sm text-muted-foreground">Newest first.</p>
          </div>
          <Link href="/requests/new" className={buttonVariants()}>
            New request
          </Link>
        </div>
        <Suspense
          fallback={<p className="text-sm text-muted-foreground">Loading…</p>}
        >
          <Requests searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
