import Link from "next/link";

import { statusLabel } from "@/components/request-badges";
import { cn } from "@/lib/utils";
import { filterHref, type RequestFilters } from "@/lib/request-filters";
import { statuses, teams } from "@/lib/requests";

type Option = { label: string; href: string; active: boolean };

function FilterRow({ label, options }: { label: string; options: Option[] }) {
  return (
    <nav aria-label={`Filter by ${label.toLowerCase()}`}>
      <ul className="flex flex-wrap items-center gap-1 text-sm">
        <li className="w-16 text-muted-foreground">{label}</li>
        {options.map((o) => (
          <li key={o.href}>
            <Link
              href={o.href}
              aria-current={o.active ? "page" : undefined}
              className={cn(
                "rounded-md px-2 py-1 transition-colors hover:bg-muted",
                o.active && "bg-muted font-medium text-foreground",
                !o.active && "text-muted-foreground",
              )}
            >
              {o.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Two rows of links, one per filter. Each link keeps the other filter as it is. */
export function RequestFilterLinks({ filters }: { filters: RequestFilters }) {
  const teamOptions: Option[] = [
    {
      label: "All",
      href: filterHref({ ...filters, team: undefined }),
      active: !filters.team,
    },
    ...teams.map((team) => ({
      label: team.charAt(0).toUpperCase() + team.slice(1),
      href: filterHref({ ...filters, team }),
      active: filters.team === team,
    })),
  ];
  const statusOptions: Option[] = [
    {
      label: "All",
      href: filterHref({ ...filters, status: undefined }),
      active: !filters.status,
    },
    ...statuses.map((status) => ({
      label: statusLabel[status],
      href: filterHref({ ...filters, status }),
      active: filters.status === status,
    })),
  ];

  return (
    <div className="flex flex-col gap-2">
      <FilterRow label="Team" options={teamOptions} />
      <FilterRow label="Status" options={statusOptions} />
    </div>
  );
}
