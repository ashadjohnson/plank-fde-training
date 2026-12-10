import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-8">
      <p className="text-sm text-muted-foreground">404</p>
      <h1 className="text-3xl font-semibold">Page not found</h1>
      <p className="max-w-prose">
        We couldn&apos;t find the page you were looking for. It may have moved,
        or the address might have a typo.
      </p>
      <div>
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          Back to home
        </Link>
      </div>
    </main>
  );
}
