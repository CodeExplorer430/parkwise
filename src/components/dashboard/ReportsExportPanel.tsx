import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ZReadingModal } from "@/components/dashboard/ZReadingModal";
import { GateSignageModal } from "@/components/dashboard/GateSignageModal";
import { formatPeso, getZoneLabel } from "@/lib/formatters";
import type { AnalyticsPayload, ReportPeriod } from "@/types/parking";
import { Banknote, Download, FileText, Printer, ReceiptText, ShieldCheck, Smartphone, Wallet } from "lucide-react";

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
  const [zOpen, setZOpen] = useState(false);
  const [signageOpen, setSignageOpen] = useState(false);
  const handleExportCsv = () => {
    if (!analytics) return;
    const pb = analytics.paymentBreakdown;
    const rows: string[][] = [
      ["ParkWise BCP Millionaire's Village Campus Report", `Period: ${period.toUpperCase()}`],
      [],
      ["Shift / Period Cash Reconciliation", "Amount / Count"],
      ["Cash Collections (PHP)", (pb?.cash ?? 0).toFixed(2)],
      ["GCash Collections (PHP)", (pb?.gcash ?? 0).toFixed(2)],
      ["Maya Collections (PHP)", (pb?.maya ?? 0).toFixed(2)],
      ["Exempt / Grace Passes", String(pb?.exemptCount ?? 0)],
      ["Admin Adjustments (PHP)", (pb?.adjustmentsTotal ?? 0).toFixed(2)],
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

  const pb = analytics?.paymentBreakdown;

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <CardTitle>Campus Occupancy, Shift Cash Reconciliation &amp; Reports</CardTitle>
          <CardDescription>
            Daily, Weekly, and Monthly payment tender breakdown, zone utilization &amp; CSV export
          </CardDescription>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40"
            role="group"
            aria-label="Report period"
          >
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
          <Button type="button" size="sm" variant="default" disabled={!analytics} onClick={() => setZOpen(true)}>
            <ReceiptText className="h-4 w-4 mr-1.5" aria-hidden="true" />
            Z-Reading (80mm)
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setSignageOpen(true)}>
            <FileText className="h-4 w-4 mr-1.5" aria-hidden="true" />
            Gate Poster (A4)
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={!analytics} onClick={handleExportCsv}>
            <Download className="h-4 w-4 mr-1.5" aria-hidden="true" />
            Export CSV
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-1.5" aria-hidden="true" />
            Print Page
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!analytics ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : (
          <>
            {/* Shift / Period Cash Reconciliation Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Banknote className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  Cash Drawer ({period})
                </div>
                <div className="font-data text-lg font-bold text-foreground mt-1">
                  {formatPeso(pb?.cash ?? 0)}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Smartphone className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  GCash Collections
                </div>
                <div className="font-data text-lg font-bold text-foreground mt-1">
                  {formatPeso(pb?.gcash ?? 0)}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Wallet className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                  Maya Collections
                </div>
                <div className="font-data text-lg font-bold text-foreground mt-1">
                  {formatPeso(pb?.maya ?? 0)}
                </div>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  Exempt / Adjustments
                </div>
                <div className="font-data text-sm font-bold text-foreground mt-1.5">
                  {pb?.exemptCount ?? 0} exempt •{" "}
                  {(pb?.adjustmentsTotal ?? 0) >= 0 ? "+" : ""}
                  {formatPeso(pb?.adjustmentsTotal ?? 0)}
                </div>
              </div>
            </div>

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
                  {analytics.zoneOccupancy.map((z) => (
                    <tr key={z.zone}>
                      <td className="py-2.5 px-3 font-medium text-foreground">
                        {getZoneLabel(z.zone)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-data">{z.total}</td>
                      <td className="py-2.5 px-3 text-right font-data">{z.occupied}</td>
                      <td className="py-2.5 px-3 text-right font-data text-emerald-800">
                        {z.available}
                      </td>
                      <td className="py-2.5 px-3 text-right font-data font-semibold">
                        {z.occupancyRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
      <ZReadingModal open={zOpen} onClose={() => setZOpen(false)} period={period} analytics={analytics} />
      <GateSignageModal open={signageOpen} onOpenChange={setSignageOpen} />
    </Card>
  );
};
