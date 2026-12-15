import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-3xl items-center justify-between p-4">
        <Link href="/" className="text-lg font-semibold">
          WorkBot
        </Link>
        <nav className="flex gap-4 text-sm">
          <Link href="/requests" className="underline-offset-4 hover:underline">
            Requests
          </Link>
          <Link href="/admin" className="underline-offset-4 hover:underline">
            Admin
          </Link>
          <Link href="/settings" className="underline-offset-4 hover:underline">
            Settings
          </Link>
        </nav>
      </div>
    </header>
  );
}
