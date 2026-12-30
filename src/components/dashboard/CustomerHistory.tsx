import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ReceiptModal } from "@/components/dashboard/ReceiptModal";
import { TicketModal } from "@/components/dashboard/TicketModal";
import { sessionsApi } from "@/lib/api";
import { formatDuration, formatPeso, getManilaDateIso, getPassCategoryLabel } from "@/lib/formatters";
import type { ParkingSession } from "@/types/parking";
import { ChevronLeft, ChevronRight, Download, Printer, QrCode } from "lucide-react";

const PAGE_SIZE = 15;

export const CustomerHistory = ({ isStaff = false }: { isStaff?: boolean }) => {
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [page, setPage] = useState(1);
  const [selectedReceipt, setSelectedReceipt] = useState<ParkingSession | null>(null);
  const [selectedStub, setSelectedStub] = useState<ParkingSession | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["sessions", "all"],
    queryFn: () => sessionsApi.list(),
  });

  const filtered = useMemo(() => {
    const items = data?.sessions ?? [];
    const term = search.trim().toLowerCase();
    return items.filter((s) => {
      if (dateFilter && !s.entryTime.startsWith(dateFilter)) return false;
      if (!term) return true;
      return (
        s.plateNumber.toLowerCase().includes(term) ||
        s.referenceNumber.toLowerCase().includes(term) ||
        (s.receiptNumber ?? "").toLowerCase().includes(term) ||
        s.slotCode.toLowerCase().includes(term) ||
        (s.stickerNumber ?? "").toLowerCase().includes(term) ||
        (s.vipName ?? "").toLowerCase().includes(term)
      );
    });
  }, [data, search, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const exportCsv = () => {
    const rows = [
      ["Reference #", "Receipt #", "Plate", "Bay", "Pass", "Time-In", "Time-Out", "Mins", "Amount (PHP)", "Tender", "Status", "Adjustment Note"],
      ...filtered.map((s) => [
        s.referenceNumber,
        s.receiptNumber ?? "",
        s.plateNumber,
        s.slotCode,
        s.passCategory,
        s.entryTime,
        s.exitTime ?? "",
        String(s.durationMinutes),
        s.amountDue.toFixed(2),
        s.paymentMethod,
        s.status,
        s.adjustmentReason,
      ]),
    ];
    const csv = rows
      .map((line) => line.map((c) => `"${c.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `parkwise-ledger-${getManilaDateIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <CardTitle>{isStaff ? "Transaction Ledger & Session Log" : "My Parking History"}</CardTitle>
          <CardDescription>
            {isStaff
              ? "Filter by plate, reference #, OR #, or date — reprint isolated thermal stubs & official receipts"
              : "Filter your campus trips by plate, reference #, or date — download official receipts & active exit QR stubs"}
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full sm:w-52">
            <Label htmlFor="history-search" className="sr-only">
              Filter sessions
            </Label>
            <Input
              id="history-search"
              placeholder="Plate, ref #, OR #, bay..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="w-36">
            <Label htmlFor="history-date" className="sr-only">
              Filter by entry date
            </Label>
            <Input
              id="history-date"
              type="date"
              value={dateFilter}
              onChange={(e) => {
                setDateFilter(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Button type="button" size="sm" variant="outline" disabled={filtered.length === 0} onClick={exportCsv}>
            <Download className="h-4 w-4 mr-1.5" aria-hidden="true" />
            CSV ({filtered.length})
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && (
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <Skeleton key={idx} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        )}
        {isError && (
          <div role="alert" className="p-3 rounded border border-destructive/40 bg-destructive/10 text-sm text-destructive">
            Could not load parking sessions from backend API.
          </div>
        )}
        {!isLoading && !isError && filtered.length === 0 && (
          <div className="py-8 text-center text-sm text-muted-foreground border border-dashed rounded-lg">
            No parking sessions match the current filters.
          </div>
        )}
        <div className="space-y-2.5">
          {pageItems.map((record) => (
            <div
              key={record.id}
              className="p-3.5 border border-border rounded-lg bg-background/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-data font-bold text-foreground">{record.plateNumber}</span>
                  <Badge variant="outline" className="font-data text-[11px]">
                    {record.referenceNumber}
                  </Badge>
                  {record.receiptNumber && (
                    <Badge variant="secondary" className="font-data text-[11px]">
                      {record.receiptNumber}
                    </Badge>
                  )}
                  <Badge variant="secondary" className="font-data text-[11px]">
                    Bay {record.slotCode}
                  </Badge>
                  <Badge variant="outline" className="text-[11px]">
                    {getPassCategoryLabel(record.passCategory)}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  In: <span className="font-data">{record.entryTime}</span>
                  {record.exitTime ? ` • Out: ${record.exitTime}` : " • Currently Parked"} •
                  Duration: <span className="font-data">{formatDuration(record.durationMinutes)}</span>
                  {record.adjustmentReason ? ` • Note: ${record.adjustmentReason}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2.5 self-start sm:self-center">
                {record.status === "parked" ? (
                  <>
                    <Badge className="bg-amber-100 text-amber-950 hover:bg-amber-100 font-data">
                      Active ({formatPeso(record.amountDue)})
                    </Badge>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      aria-label={`View QR entry stub for ${record.referenceNumber}`}
                      onClick={() => setSelectedStub(record)}
                    >
                      <QrCode className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                      Stub
                    </Button>
                  </>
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
                      aria-label={`Print official receipt for ${record.referenceNumber}`}
                      onClick={() => setSelectedReceipt(record)}
                    >
                      <Printer className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                      Receipt
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-muted-foreground">
            <span>
              Page <strong className="font-data text-foreground">{safePage}</strong> of{" "}
              <strong className="font-data text-foreground">{totalPages}</strong> ({filtered.length}{" "}
              records)
            </span>
            <div className="flex gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Prev
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
      <ReceiptModal session={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      <TicketModal session={selectedStub} onClose={() => setSelectedStub(null)} />
    </Card>
  );
};
