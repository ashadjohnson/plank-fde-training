import Link from "next/link";

import { SiteHeader } from "@/components/site-header";
import { StatusWidget } from "@/components/status-widget";
import { buttonVariants } from "@/components/ui/button";
import { config } from "@/lib/config";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
        <h1 className="text-3xl font-semibold">WorkBot</h1>
        <p className="max-w-prose">
          WorkBot automates repetitive workflows for operations, finance and
          support teams. It takes over routine handoffs, so people can spend
          more of their time on the cases that need judgment.
        </p>
        <div className="flex gap-3">
          <Link href="/settings" className={buttonVariants({ size: "lg" })}>
            Settings
          </Link>
          <Link
            href="/api/health"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            Health check
          </Link>
        </div>
        <StatusWidget environment={config.environment} commit={config.commit} />
      </main>
    </>
  );
}
