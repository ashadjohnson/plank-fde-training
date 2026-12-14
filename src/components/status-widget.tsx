import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type StatusWidgetProps = {
  environment: string;
  commit: string;
};

export function StatusWidget({ environment, commit }: StatusWidgetProps) {
  return (
    <Card size="sm" aria-label="Deployment status">
      <CardHeader>
        <CardTitle>Deployment status</CardTitle>
        <CardDescription>What this deployment is running.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span>Environment</span>
          <Badge>{environment}</Badge>
        </div>
        <div className="flex items-center justify-between">
          <span>Commit</span>
          <Badge variant="secondary">{commit}</Badge>
        </div>
        <Link
          href="/api/health"
          className="self-start text-sm underline-offset-4 hover:underline"
        >
          View health check
        </Link>
      </CardContent>
    </Card>
  );
}
