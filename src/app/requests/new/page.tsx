import type { Metadata } from "next";

import { RequestForm } from "@/components/request-form";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "New request",
};

export default function NewRequestPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">New request</h1>
          <p className="text-sm text-muted-foreground">
            Describe what you need and which team should pick it up.
          </p>
        </div>
        <div className="max-w-xl">
          <RequestForm />
        </div>
      </main>
    </>
  );
}
