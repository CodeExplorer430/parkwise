import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { auditLogsApi } from "@/lib/api";
import { getManilaDateIso } from "@/lib/formatters";
import { Download, ShieldCheck } from "lucide-react";

export const AuditLogPanel = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: () => auditLogsApi.list(100),
  });

  const logs = data?.logs ?? [];

  const exportCsv = () => {
    const rows: string[][] = [
      ["Timestamp (PHT)", "Actor", "Action", "Target", "Details"],
      ...logs.map((l) => [l.createdAt, l.actorName, l.action, l.target, l.details]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `parkwise-bcp-audit-log-${getManilaDateIso()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            Security &amp; Operations Audit Trail
          </CardTitle>
          <CardDescription>
            Immutable record of fee adjustments, lost-ticket penalties, watchlist overrides, and
            password resets
          </CardDescription>
        </div>
        <Button type="button" size="sm" variant="outline" disabled={logs.length === 0} onClick={exportCsv}>
          <Download className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
          Export Audit CSV
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Loading audit trail...</p>
        ) : logs.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center border border-dashed rounded-lg">
            No security audit events recorded yet.
          </p>
        ) : (
          <div className="rounded-lg border border-border overflow-x-auto max-h-80 overflow-y-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-muted/95 backdrop-blur-sm">
                <tr className="border-b border-border uppercase text-muted-foreground">
                  <th className="py-2.5 px-3">Timestamp (PHT)</th>
                  <th className="py-2.5 px-3">Actor</th>
                  <th className="py-2.5 px-3">Action</th>
                  <th className="py-2.5 px-3">Target</th>
                  <th className="py-2.5 px-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/30">
                    <td className="py-2 px-3 font-data whitespace-nowrap text-muted-foreground">
                      {log.createdAt}
                    </td>
                    <td className="py-2 px-3 font-medium text-foreground whitespace-nowrap">
                      {log.actorName}
                    </td>
                    <td className="py-2 px-3">
                      <Badge variant="outline" className="font-data text-[10px]">
                        {log.action}
                      </Badge>
                    </td>
                    <td className="py-2 px-3 font-data font-semibold text-foreground whitespace-nowrap">
                      {log.target || "—"}
                    </td>
                    <td className="py-2 px-3 text-muted-foreground">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
