import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sessionsApi } from "@/lib/api";
import { formatDuration, formatPeso, getPassCategoryLabel } from "@/lib/formatters";

export const CustomerHistory = ({ isStaff = false }: { isStaff?: boolean }) => {
  const [search, setSearch] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["sessions", "all"],
    queryFn: () => sessionsApi.list(),
  });

  const filtered = useMemo(() => {
    const items = data?.sessions ?? [];
    const term = search.trim().toLowerCase();
    if (!term) {
      return items;
    }
    return items.filter(
      (s) =>
        s.plateNumber.toLowerCase().includes(term) ||
        s.referenceNumber.toLowerCase().includes(term) ||
        s.slotCode.toLowerCase().includes(term) ||
        (s.stickerNumber ?? "").toLowerCase().includes(term) ||
        (s.vipName ?? "").toLowerCase().includes(term)
    );
  }, [data, search]);

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <CardTitle>{isStaff ? "Campus Parking Session Log" : "My Parking History"}</CardTitle>
          <CardDescription>
            Active and completed entries with reference numbers, duration, and ₱ receipts
          </CardDescription>
        </div>
        <div className="w-full sm:w-64">
          <Label htmlFor="history-search" className="sr-only">
            Filter sessions
          </Label>
          <Input
            id="history-search"
            placeholder="Filter by plate, ref #, bay..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </CardHeader>
      <CardContent>
        {isLoading && (
          <div className="py-6 text-center text-sm text-slate-500">Loading session history...</div>
        )}
        {isError && (
          <div role="alert" className="p-3 rounded border border-red-200 bg-red-50 text-sm text-red-700">
            Could not load parking sessions from backend API.
          </div>
        )}
        {!isLoading && !isError && filtered.length === 0 && (
          <div className="py-8 text-center text-sm text-slate-500 border border-dashed rounded-lg">
            No parking sessions found.
          </div>
        )}
        <div className="space-y-3">
          {filtered.map((record) => (
            <div
              key={record.id}
              className="p-4 border border-slate-200 rounded-lg bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900">{record.plateNumber}</span>
                  <Badge variant="outline">{record.referenceNumber}</Badge>
                  <Badge variant="secondary">Bay {record.slotCode}</Badge>
                  <Badge variant="outline">{getPassCategoryLabel(record.passCategory)}</Badge>
                </div>
                <p className="text-xs text-slate-600">
                  In: {record.entryTime}
                  {record.exitTime ? ` • Out: ${record.exitTime}` : " • Currently Parked"} •
                  Duration: {formatDuration(record.durationMinutes)}
                </p>
              </div>
              <div className="flex items-center gap-3 self-start sm:self-center">
                {record.status === "parked" ? (
                  <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">
                    Active ({formatPeso(record.amountDue)})
                  </Badge>
                ) : (
                  <div className="text-right">
                    <div className="font-bold text-slate-900">{formatPeso(record.amountDue)}</div>
                    <div className="text-xs uppercase text-emerald-700 font-medium">
                      {record.paymentStatus}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
