import { config } from "@/lib/config";

function escapeCsv(value: string) {
  return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

export function GET() {
  const rows = [
    ["setting", "value"],
    ["environment", config.environment],
    ["commit", config.commit],
  ];
  const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n");

  return new Response(`${csv}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="settings.csv"',
      "Cache-Control": "no-store",
    },
  });
}
