import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ReceiptModal } from "@/components/dashboard/ReceiptModal";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { useAccessibility } from "@/lib/accessibility";
import { ApiError, sessionsApi } from "@/lib/api";
import { formatDuration, formatPeso, getPassCategoryLabel } from "@/lib/formatters";
import type { ParkingSession, PaymentMethod } from "@/types/parking";
import { AlertTriangle, Printer, Receipt, Search } from "lucide-react";

interface GateTimeOutPanelProps {
  activeSessions: ParkingSession[];
  onSuccess: () => Promise<void>;
}

export const GateTimeOutPanel = ({ activeSessions, onSuccess }: GateTimeOutPanelProps) => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { toast } = useToast();
  const { announce } = useAccessibility();

  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupResults, setLookupResults] = useState<ParkingSession[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [manualAdjustment, setManualAdjustment] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [isCheckingOutId, setIsCheckingOutId] = useState<number | null>(null);
  const [lastReceipt, setLastReceipt] = useState<ParkingSession | null>(null);
  const [receiptOpen, setReceiptOpen] = useState<ParkingSession | null>(null);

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
    const parsedAdj = isAdmin && manualAdjustment.trim() !== "" ? Number(manualAdjustment) : 0;
    if (parsedAdj !== 0 && adjustmentReason.trim() === "") {
      toast({
        title: "Audit reason required",
        description: "Provide a reason for applying a manual fee discount or adjustment.",
        variant: "destructive",
      });
      return;
    }

    setIsCheckingOutId(session.id);
    try {
      const res = await sessionsApi.timeOut({
        sessionId: session.id,
        paymentMethod,
        manualAdjustment: parsedAdj !== 0 ? parsedAdj : undefined,
        adjustmentReason: parsedAdj !== 0 ? adjustmentReason.trim() : undefined,
      });
      setLastReceipt(res.session);
      setReceiptOpen(res.session);
      setManualAdjustment("");
      setAdjustmentReason("");
      setLookupResults((prev) => prev.filter((item) => item.id !== session.id));
      await onSuccess();
      const msg = `Bay ${res.session.slotCode} released. Receipt ${res.session.receiptNumber}.`;
      announce(msg);
      toast({ title: "Time-Out completed", description: msg });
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
      <form onSubmit={handleLookup} className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6">
          <Label htmlFor="timeout-lookup" className="sr-only">
            Search by Reference Number, Sticker Number, VIP Name, or Plate Number
          </Label>
          <Input
            id="timeout-lookup"
            placeholder="Reference # (BCP-...), Sticker #, VIP Name, or Plate #"
            value={lookupQuery}
            onChange={(e) => setLookupQuery(e.target.value)}
          />
        </div>
        <div className="md:col-span-3">
          <Label htmlFor="timeout-pay-method" className="sr-only">
            Payment Method
          </Label>
          <Select
            value={paymentMethod}
            onValueChange={(val) => setPaymentMethod(val as PaymentMethod)}
          >
            <SelectTrigger id="timeout-pay-method">
              <SelectValue placeholder="Payment Method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cash">Cash (₱)</SelectItem>
              <SelectItem value="gcash">GCash</SelectItem>
              <SelectItem value="maya">Maya</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="md:col-span-3">
          <Button type="submit" disabled={isSearching} variant="secondary" className="w-full">
            <Search className="w-4 h-4 mr-1.5" aria-hidden="true" />
            {isSearching ? "Searching..." : "Lookup"}
          </Button>
        </div>
      </form>

      {isAdmin && (
        <div className="rounded-lg border border-border bg-muted/30 p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label htmlFor="admin-adj-amt" className="text-xs">
              Admin Adjustment (₱, e.g. -20 discount)
            </Label>
            <Input
              id="admin-adj-amt"
              type="number"
              step="5"
              placeholder="0"
              value={manualAdjustment}
              onChange={(e) => setManualAdjustment(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <Label htmlFor="admin-adj-reason" className="text-xs">
              Audit Reason (required when applying adjustment)
            </Label>
            <Input
              id="admin-adj-reason"
              placeholder="e.g. Campus event volunteer discount or PWD waiver"
              value={adjustmentReason}
              onChange={(e) => setAdjustmentReason(e.target.value)}
            />
          </div>
        </div>
      )}

      {lastReceipt && (
        <div
          role="status"
          className="rounded-lg border border-primary/30 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-0.5 text-sm">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <Receipt className="h-4 w-4 text-primary" aria-hidden="true" />
              Settled — <span className="font-data">{lastReceipt.receiptNumber}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Plate <strong className="font-data text-foreground">{lastReceipt.plateNumber}</strong>{" "}
              exited Bay <strong className="font-data">{lastReceipt.slotCode}</strong> •{" "}
              {formatDuration(lastReceipt.durationMinutes)} •{" "}
              <strong className="font-data text-foreground">
                {formatPeso(lastReceipt.amountDue)}
              </strong>{" "}
              ({lastReceipt.paymentMethod.toUpperCase()})
            </p>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => setReceiptOpen(lastReceipt)}>
            <Printer className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            View / Print Receipt
          </Button>
        </div>
      )}

      {displayedActive.length === 0 ? (
        <div className="text-center py-8 text-sm text-muted-foreground border border-dashed rounded-lg">
          No active parked vehicles match this search.
        </div>
      ) : (
        <div className="space-y-3">
          {displayedActive.map((session) => (
            <div
              key={session.id}
              className="p-4 rounded-lg border border-border bg-card flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-data font-bold text-foreground">{session.plateNumber}</span>
                  <Badge variant="outline" className="font-data">
                    {session.referenceNumber}
                  </Badge>
                  <Badge variant="secondary">{getPassCategoryLabel(session.passCategory)}</Badge>
                  <Badge className="bg-primary text-primary-foreground font-data">
                    Bay {session.slotCode}
                  </Badge>
                  {session.isOverstay && (
                    <Badge variant="destructive" className="gap-1">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      Overstay
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {session.vehicleTypeName} • In:{" "}
                  <span className="font-data">{session.entryTime}</span> • Elapsed:{" "}
                  <strong className="font-data text-foreground">
                    {formatDuration(session.durationMinutes)}
                  </strong>
                  {session.stickerNumber ? ` • Sticker: ${session.stickerNumber}` : ""}
                  {session.vipName ? ` • VIP: ${session.vipName}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-xs text-muted-foreground">Computed Due</div>
                  <div className="text-lg font-data font-bold text-foreground">
                    {formatPeso(session.amountDue)}
                  </div>
                </div>
                <Button
                  variant="destructive"
                  disabled={isCheckingOutId === session.id}
                  onClick={() => handleTimeOut(session)}
                >
                  {isCheckingOutId === session.id ? "Settling..." : "Time-Out & Receipt"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ReceiptModal session={receiptOpen} onClose={() => setReceiptOpen(null)} />
    </div>
  );
};
