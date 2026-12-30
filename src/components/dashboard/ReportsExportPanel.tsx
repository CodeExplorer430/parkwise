import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatPeso, getZoneLabel } from "@/lib/formatters";
import type { AnalyticsPayload, ReportPeriod } from "@/types/parking";
import { Download, Printer } from "lucide-react";

interface ReportsExportPanelProps {
  period: ReportPeriod;
  onPeriodChange: (period: ReportPeriod) => void;
  analytics?: AnalyticsPayload;
}

export const ReportsExportPanel = ({
  period,
  onPeriodChange,
  analytics,
}: ReportsExportPanelProps) => {
  const handleExportCsv = () => {
    if (!analytics) return;
    const rows: string[][] = [
      ["ParkWise BCP Millionaire's Village Campus Report", `Period: ${period.toUpperCase()}`],
      [],
      ["Date", "Sessions", "Revenue (PHP)"],
      ...analytics.weeklyRevenue.map((r) => [r.fullDate, String(r.sessions), r.revenue.toFixed(2)]),
      [],
      ["Campus Zone", "Total Bays", "Occupied", "Available", "Occupancy %"],
      ...analytics.zoneOccupancy.map((z) => [
        getZoneLabel(z.zone),
        String(z.total),
        String(z.occupied),
        String(z.available),
        `${z.occupancyRate}%`,
      ]),
    ];

    const csv = rows
      .map((line) => line.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `parkwise-bcp-${period}-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <CardTitle>Campus Occupancy &amp; Period Reports</CardTitle>
          <CardDescription>
            Switch between Daily, Weekly, and Monthly windows or export CSV / printable summary
          </CardDescription>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40" role="group" aria-label="Report period">
            {(["daily", "weekly", "monthly"] as ReportPeriod[]).map((p) => (
              <Button
                key={p}
                type="button"
                size="sm"
                variant={period === p ? "default" : "ghost"}
                className="capitalize h-8"
                onClick={() => onPeriodChange(p)}
              >
                {p}
              </Button>
            ))}
          </div>
          <Button type="button" size="sm" variant="outline" disabled={!analytics} onClick={handleExportCsv}>
            <Download className="h-4 w-4 mr-1.5" aria-hidden="true" />
            Export CSV
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-1.5" aria-hidden="true" />
            Print
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {analytics && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 px-4 py-3 text-sm">
            <div>
              <span className="text-muted-foreground">Selected Period Collections: </span>
              <strong className="font-data text-foreground">
                {formatPeso(analytics.kpis.periodRevenue)}
              </strong>
            </div>
            <div>
              <span className="text-muted-foreground">Overall Occupancy: </span>
              <strong className="font-data text-foreground">
                {analytics.kpis.occupancyRate}% ({analytics.kpis.occupiedSlots}/
                {analytics.kpis.totalSlots} bays)
              </strong>
            </div>
          </div>
        )}

        <div className="rounded-lg border border-border overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                <th className="py-2.5 px-3">Campus Zone</th>
                <th className="py-2.5 px-3 text-right">Total Bays</th>
                <th className="py-2.5 px-3 text-right">Occupied</th>
                <th className="py-2.5 px-3 text-right">Available</th>
                <th className="py-2.5 px-3 text-right">Occupancy Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(analytics?.zoneOccupancy ?? []).map((z) => (
                <tr key={z.zone}>
                  <td className="py-2.5 px-3 font-medium text-foreground">{getZoneLabel(z.zone)}</td>
                  <td className="py-2.5 px-3 text-right font-data">{z.total}</td>
                  <td className="py-2.5 px-3 text-right font-data">{z.occupied}</td>
                  <td className="py-2.5 px-3 text-right font-data text-emerald-800">{z.available}</td>
                  <td className="py-2.5 px-3 text-right font-data font-semibold">
                    {z.occupancyRate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
};
