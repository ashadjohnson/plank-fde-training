import Link from "next/link";

export default function RequestNotFound() {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-2xl font-semibold">Request not found</h1>
      <p className="text-muted-foreground">
        No request has this id. It might have been removed, or the link might be
        mistyped.
      </p>
      <Link href="/requests" className="underline-offset-4 hover:underline">
        Back to all requests
      </Link>
    </div>
  );
}
