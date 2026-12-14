import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { RequestTable } from "@/components/request-table";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import { listRequests } from "@/lib/requests";

export const metadata: Metadata = {
  title: "Requests",
};

async function Requests() {
  // The list lives in memory, so read it per request rather than at build time.
  await connection();
  return <RequestTable requests={listRequests()} />;
}

export default function RequestsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-8">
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
          <Requests />
        </Suspense>
      </main>
    </>
  );
}
