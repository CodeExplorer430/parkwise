import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ApiError, sessionsApi } from "@/lib/api";
import { formatDuration, formatPeso, getPassCategoryLabel } from "@/lib/formatters";
import type { ParkingSession } from "@/types/parking";
import { Receipt, Search } from "lucide-react";

interface GateTimeOutPanelProps {
  activeSessions: ParkingSession[];
  onSuccess: () => Promise<void>;
}

export const GateTimeOutPanel = ({ activeSessions, onSuccess }: GateTimeOutPanelProps) => {
  const { toast } = useToast();
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupResults, setLookupResults] = useState<ParkingSession[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isCheckingOutId, setIsCheckingOutId] = useState<number | null>(null);
  const [lastReceipt, setLastReceipt] = useState<ParkingSession | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupQuery.trim()) {
      setLookupResults(activeSessions);
      return;
    }
    setIsSearching(true);
    try {
      const res = await sessionsApi.lookup(lookupQuery.trim());
      setLookupResults(res.sessions);
      if (res.sessions.length === 0) {
        toast({
          title: "No active match",
          description: `No parked vehicle matched "${lookupQuery.trim()}".`,
        });
      }
    } catch (error) {
      toast({
        title: "Lookup failed",
        description: error instanceof ApiError ? error.message : "Could not search sessions.",
        variant: "destructive",
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleTimeOut = async (session: ParkingSession) => {
    setIsCheckingOutId(session.id);
    try {
      const res = await sessionsApi.timeOut({ sessionId: session.id });
      setLastReceipt(res.session);
      setLookupResults((prev) => prev.filter((item) => item.id !== session.id));
      await onSuccess();
      toast({
        title: "Time-Out completed",
        description: `Bay ${res.session.slotCode} released. Total due: ${formatPeso(res.session.amountDue)}.`,
      });
    } catch (error) {
      toast({
        title: "Time-Out failed",
        description: error instanceof ApiError ? error.message : "Could not complete Time-Out.",
        variant: "destructive",
      });
    } finally {
      setIsCheckingOutId(null);
    }
  };

  const displayedActive =
    lookupResults.length > 0 || lookupQuery.trim() !== "" ? lookupResults : activeSessions;

  return (
    <div className="space-y-5">
      <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Label htmlFor="timeout-lookup" className="sr-only">
            Search by Reference Number, Sticker Number, VIP Name, or Plate Number
          </Label>
          <Input
            id="timeout-lookup"
            placeholder="Enter Reference # (BCP-...), Sticker #, VIP Name, or Plate #"
            value={lookupQuery}
            onChange={(e) => setLookupQuery(e.target.value)}
          />
        </div>
        <Button type="submit" disabled={isSearching} variant="secondary">
          <Search className="w-4 h-4 mr-1.5" aria-hidden="true" />
          {isSearching ? "Searching..." : "Lookup"}
        </Button>
      </form>

      {lastReceipt && (
        <div role="status" className="rounded-lg border border-blue-200 bg-blue-50 p-4 space-y-1">
          <div className="flex items-center gap-2 font-semibold text-blue-950">
            <Receipt className="h-4 w-4" aria-hidden="true" />
            Time-Out Receipt — {lastReceipt.referenceNumber}
          </div>
          <p className="text-sm text-blue-900">
            Plate <strong>{lastReceipt.plateNumber}</strong> exited Bay{" "}
            <strong>{lastReceipt.slotCode}</strong> after{" "}
            <strong>{formatDuration(lastReceipt.durationMinutes)}</strong> • Amount Due:{" "}
            <strong>{formatPeso(lastReceipt.amountDue)}</strong> (
            {lastReceipt.paymentStatus.toUpperCase()})
          </p>
        </div>
      )}

      {displayedActive.length === 0 ? (
        <div className="text-center py-8 text-sm text-slate-500 border border-dashed rounded-lg">
          No active parked vehicles match this search.
        </div>
      ) : (
        <div className="space-y-3">
          {displayedActive.map((session) => (
            <div
              key={session.id}
              className="p-4 rounded-lg border border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900">{session.plateNumber}</span>
                  <Badge variant="outline">{session.referenceNumber}</Badge>
                  <Badge variant="secondary">{getPassCategoryLabel(session.passCategory)}</Badge>
                  <Badge className="bg-slate-900 text-white">Bay {session.slotCode}</Badge>
                </div>
                <p className="text-xs text-slate-600">
                  {session.vehicleTypeName} • In: {session.entryTime} • Elapsed:{" "}
                  <strong>{formatDuration(session.durationMinutes)}</strong>
                  {session.stickerNumber ? ` • Sticker: ${session.stickerNumber}` : ""}
                  {session.vipName ? ` • VIP: ${session.vipName}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-xs text-slate-500">Current Due</div>
                  <div className="text-lg font-bold text-slate-900">
                    {formatPeso(session.amountDue)}
                  </div>
                </div>
                <Button
                  variant="destructive"
                  disabled={isCheckingOutId === session.id}
                  onClick={() => handleTimeOut(session)}
                >
                  {isCheckingOutId === session.id ? "Processing..." : "Confirm Time-Out"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
