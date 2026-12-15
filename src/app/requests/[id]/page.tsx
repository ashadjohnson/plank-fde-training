import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { RequestDetail } from "@/components/request-detail";
import { SiteHeader } from "@/components/site-header";
import { StatusForm } from "@/components/status-form";
import { getRequest } from "@/lib/requests";

export const metadata: Metadata = {
  title: "Request",
};

async function Request({
  params,
}: {
  params: PageProps<"/requests/[id]">["params"];
}) {
  const { id } = await params;
  // The list lives in memory, so read it per request rather than at build time.
  await connection();
  const request = getRequest(id);
  if (!request) notFound();
  return (
    <>
      <RequestDetail request={request} />
      {/* Keyed by status so the select shows the saved value after a change. */}
      <StatusForm
        key={request.status}
        id={request.id}
        status={request.status}
      />
    </>
  );
}

export default function RequestPage({ params }: PageProps<"/requests/[id]">) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-8">
        <Link
          href="/requests"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          ← All requests
        </Link>
        <Suspense
          fallback={<p className="text-sm text-muted-foreground">Loading…</p>}
        >
          <Request params={params} />
        </Suspense>
      </main>
    </>
  );
}
