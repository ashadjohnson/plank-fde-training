import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { config } from "@/lib/config";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <main className="mx-auto max-w-xl p-8">
      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span>Environment</span>
            <Badge>{config.environment}</Badge>
          </div>
          <div className="flex items-center justify-between">
            <span>Commit</span>
            <Badge variant="secondary">{config.commit}</Badge>
          </div>
          <a
            href="/api/settings/export"
            download="settings.csv"
            className={buttonVariants({
              variant: "outline",
              className: "self-start",
            })}
          >
            Export CSV
          </a>
        </CardContent>
      </Card>
    </main>
  );
}
