import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t">
      <div className="mx-auto flex max-w-5xl items-center justify-between p-4 text-sm text-muted-foreground">
        <span>WorkBot</span>
        <nav className="flex gap-4">
          <Link
            href="/admin/settings"
            className="underline-offset-4 hover:underline"
          >
            Settings
          </Link>
          <Link
            href="/api/health"
            className="underline-offset-4 hover:underline"
          >
            Health check
          </Link>
        </nav>
      </div>
    </footer>
  );
}
