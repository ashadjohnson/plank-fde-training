import Link from "next/link";

export const adminLinks = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/settings", label: "Settings" },
] as const;

export function AdminNav() {
  return (
    <nav aria-label="Admin" className="flex flex-col gap-1 text-sm">
      <p className="px-2 pb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
        Admin
      </p>
      {adminLinks.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className="rounded-md px-2 py-1.5 hover:bg-muted"
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
