import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ReceiptModal } from "@/components/dashboard/ReceiptModal";
import { sessionsApi } from "@/lib/api";
import { formatDuration, formatPeso, getPassCategoryLabel } from "@/lib/formatters";
import type { ParkingSession } from "@/types/parking";
import { Printer } from "lucide-react";

export const CustomerHistory = ({ isStaff = false }: { isStaff?: boolean }) => {
  const [search, setSearch] = useState("");
  const [selectedReceipt, setSelectedReceipt] = useState<ParkingSession | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["sessions", "all"],
    queryFn: () => sessionsApi.list(),
  });

  const filtered = useMemo(() => {
    const items = data?.sessions ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (s) =>
        s.plateNumber.toLowerCase().includes(term) ||
        s.referenceNumber.toLowerCase().includes(term) ||
        (s.receiptNumber ?? "").toLowerCase().includes(term) ||
        s.slotCode.toLowerCase().includes(term) ||
        (s.stickerNumber ?? "").toLowerCase().includes(term) ||
        (s.vipName ?? "").toLowerCase().includes(term)
    );
  }, [data, search]);

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <CardTitle>{isStaff ? "Transaction Ledger & Session Log" : "My Parking History"}</CardTitle>
          <CardDescription>
            Active and completed campus entries with reference tickets, official receipts, and ₱ totals
          </CardDescription>
        </div>
        <div className="w-full sm:w-64">
          <Label htmlFor="history-search" className="sr-only">
            Filter sessions
          </Label>
          <Input
            id="history-search"
            placeholder="Filter plate, ref #, OR #, bay..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </CardHeader>
      <CardContent>
        {isLoading && (
          <div className="py-6 text-center text-sm text-muted-foreground">Loading session history...</div>
        )}
        {isError && (
          <div role="alert" className="p-3 rounded border border-destructive/40 bg-destructive/10 text-sm text-destructive">
            Could not load parking sessions from backend API.
          </div>
        )}
        {!isLoading && !isError && filtered.length === 0 && (
          <div className="py-8 text-center text-sm text-muted-foreground border border-dashed rounded-lg">
            No parking sessions found.
          </div>
        )}
        <div className="space-y-3">
          {filtered.map((record) => (
            <div
              key={record.id}
              className="p-4 border border-border rounded-lg bg-background/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-data font-bold text-foreground">{record.plateNumber}</span>
                  <Badge variant="outline" className="font-data">
                    {record.referenceNumber}
                  </Badge>
                  {record.receiptNumber && (
                    <Badge variant="secondary" className="font-data">
                      {record.receiptNumber}
                    </Badge>
                  )}
                  <Badge variant="secondary" className="font-data">
                    Bay {record.slotCode}
                  </Badge>
                  <Badge variant="outline">{getPassCategoryLabel(record.passCategory)}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  In: <span className="font-data">{record.entryTime}</span>
                  {record.exitTime ? ` • Out: ${record.exitTime}` : " • Currently Parked"} •
                  Duration: <span className="font-data">{formatDuration(record.durationMinutes)}</span>
                  {record.adjustmentReason ? ` • Adjusted: ${record.adjustmentReason}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3 self-start sm:self-center">
                {record.status === "parked" ? (
                  <Badge className="bg-amber-100 text-amber-950 hover:bg-amber-100 font-data">
                    Active ({formatPeso(record.amountDue)})
                  </Badge>
                ) : (
                  <>
                    <div className="text-right">
                      <div className="font-data font-bold text-foreground">
                        {formatPeso(record.amountDue)}
                      </div>
                      <div className="text-[11px] uppercase text-emerald-800 font-medium">
                        {record.paymentMethod} • {record.paymentStatus}
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label={`View receipt for ${record.referenceNumber}`}
                      onClick={() => setSelectedReceipt(record)}
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
      <ReceiptModal session={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
    </Card>
  );
};
