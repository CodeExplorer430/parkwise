import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ReceiptModal } from "@/components/dashboard/ReceiptModal";
import { TicketModal } from "@/components/dashboard/TicketModal";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { useAccessibility } from "@/lib/accessibility";
import { ApiError, sessionsApi, settingsApi } from "@/lib/api";
import { formatDuration, formatPeso, getPassCategoryLabel } from "@/lib/formatters";
import { playAlert, playCheckout } from "@/lib/sound";
import type { ParkingSession, PaymentMethod } from "@/types/parking";
import { AlertTriangle, Loader2, Printer, QrCode, Receipt, Search } from "lucide-react";

interface GateTimeOutPanelProps {
  activeSessions: ParkingSession[];
  onSuccess: () => Promise<void>;
  externalQuery?: { value: string; nonce: number } | null;
  onOpenScanner?: () => void;
}

export const GateTimeOutPanel = ({
  activeSessions,
  onSuccess,
  externalQuery,
  onOpenScanner,
}: GateTimeOutPanelProps) => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const { toast } = useToast();
  const { announce } = useAccessibility();

  const { data: settingsData } = useQuery({ queryKey: ["settings"], queryFn: () => settingsApi.get() });
  const lostTicketFee = settingsData?.settings?.lostTicketFee ?? 50;

  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupResults, setLookupResults] = useState<ParkingSession[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [lostTicket, setLostTicket] = useState(false);
  const [manualAdjustment, setManualAdjustment] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [isCheckingOutId, setIsCheckingOutId] = useState<number | null>(null);
  const [lastReceipt, setLastReceipt] = useState<ParkingSession | null>(null);
  const [receiptOpen, setReceiptOpen] = useState<ParkingSession | null>(null);
  const [ticketOpen, setTicketOpen] = useState<ParkingSession | null>(null);

  const runLookup = async (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) {
      setLookupResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const res = await sessionsApi.lookup(cleaned);
      setLookupResults(res.sessions);
      if (res.sessions.length === 0) {
        toast({
          title: "No active match",
          description: `No parked vehicle matched "${cleaned}".`,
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

  useEffect(() => {
    if (!externalQuery?.value) return;
    setLookupQuery(externalQuery.value);
    void runLookup(externalQuery.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalQuery]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    await runLookup(lookupQuery);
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
        lostTicket: lostTicket || undefined,
        manualAdjustment: parsedAdj !== 0 ? parsedAdj : undefined,
        adjustmentReason: parsedAdj !== 0 ? adjustmentReason.trim() : undefined,
      });
      setLastReceipt(res.session);
      setReceiptOpen(res.session);
      setLostTicket(false);
      setManualAdjustment("");
      setAdjustmentReason("");
      setLookupQuery("");
      setLookupResults([]);
      await onSuccess();
      const msg = `Bay ${res.session.slotCode} released. Receipt ${res.session.receiptNumber}.`;
      playCheckout();
      announce(msg);
      toast({ title: "Time-Out completed", description: msg });
    } catch (error) {
      playAlert();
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
    lookupQuery.trim() !== "" ? lookupResults : activeSessions;

  return (
    <div className="space-y-4">
      <form onSubmit={handleLookup} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-6">
          <Label htmlFor="timeout-lookup" className="sr-only">
            Search by Reference Number, Sticker Number, VIP Name, or Plate Number
          </Label>
          <Input
            id="timeout-lookup"
            className="h-11"
            placeholder="Scan or type Ref #, Sticker #, VIP, Plate #"
            value={lookupQuery}
            onChange={(e) => {
              setLookupQuery(e.target.value);
              if (!e.target.value.trim()) setLookupResults([]);
            }}
          />
        </div>
        <div className="sm:col-span-3">
          <Label htmlFor="timeout-pay-method" className="sr-only">
            Payment Method
          </Label>
          <Select
            value={paymentMethod}
            onValueChange={(val) => setPaymentMethod(val as PaymentMethod)}
          >
            <SelectTrigger id="timeout-pay-method" className="h-11">
              <SelectValue placeholder="Payment" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cash">Cash (₱)</SelectItem>
              <SelectItem value="gcash">GCash</SelectItem>
              <SelectItem value="maya">Maya</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-3 flex gap-1.5">
          <Button type="submit" disabled={isSearching} variant="secondary" className="flex-1 h-11">
            <Search className="w-4 h-4 mr-1" aria-hidden="true" />
            {isSearching ? "..." : "Find"}
          </Button>
          {onOpenScanner && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Scan ticket QR or barcode"
              onClick={onOpenScanner}
              className="h-11 w-11 shrink-0"
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </form>

      <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
        <div>
          <Label htmlFor="timeout-lost-ticket" className="text-xs font-semibold">
            Lost Entry Claim Stub (+{formatPeso(lostTicketFee)} penalty)
          </Label>
          <p className="text-[11px] text-muted-foreground">
            Automatically adds {formatPeso(lostTicketFee)} lost-ticket fee and audit note to the Official Receipt
          </p>
        </div>
        <Switch id="timeout-lost-ticket" checked={lostTicket} onCheckedChange={setLostTicket} />
      </div>

      {isAdmin && (
        <div className="rounded-lg border border-border bg-muted/30 p-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="space-y-1">
            <Label htmlFor="admin-adj-amt" className="text-xs">
              Adjustment (₱, e.g. -20)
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
              Audit Reason (required when adjusting)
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
          className="rounded-lg border border-primary/30 bg-primary/5 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
        >
          <div className="space-y-0.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-foreground text-sm">
              <Receipt className="h-4 w-4 text-primary" aria-hidden="true" />
              Settled — <span className="font-data">{lastReceipt.receiptNumber}</span>
            </div>
            <p className="text-muted-foreground">
              <strong className="font-data text-foreground">{lastReceipt.plateNumber}</strong> • Bay{" "}
              <strong className="font-data">{lastReceipt.slotCode}</strong> •{" "}
              <strong className="font-data text-foreground">
                {formatPeso(lastReceipt.amountDue)}
              </strong>{" "}
              ({lastReceipt.paymentMethod.toUpperCase()})
            </p>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => setReceiptOpen(lastReceipt)}>
            <Printer className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            Receipt
          </Button>
        </div>
      )}

      {displayedActive.length === 0 ? (
        <div className="text-center py-8 text-sm text-muted-foreground border border-dashed rounded-lg">
          No active parked vehicles match this search.
        </div>
      ) : (
        <div className="space-y-2.5">
          {displayedActive.map((session) => (
            <div
              key={session.id}
              className="p-3.5 rounded-lg border border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-data font-bold text-foreground">{session.plateNumber}</span>
                  <Badge variant="outline" className="font-data text-[11px]">
                    {session.referenceNumber}
                  </Badge>
                  <Badge className="bg-primary text-primary-foreground font-data text-[11px]">
                    Bay {session.slotCode}
                  </Badge>
                  {session.isOverstay && (
                    <Badge variant="destructive" className="gap-1 text-[11px]">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      Overstay
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {getPassCategoryLabel(session.passCategory)} • {session.vehicleTypeName} •{" "}
                  <strong className="font-data text-foreground">
                    {formatDuration(session.durationMinutes)}
                  </strong>
                </p>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                {(() => {
                  const rawAdj =
                    isAdmin && manualAdjustment.trim() !== "" && Number.isFinite(Number(manualAdjustment))
                      ? Number(manualAdjustment)
                      : 0;
                  const lostDelta = lostTicket ? lostTicketFee : 0;
                  const previewTotal = Math.max(0, session.amountDue + lostDelta + rawAdj);
                  const hasDelta = lostDelta !== 0 || rawAdj !== 0;
                  return (
                    <div className="text-left sm:text-right mr-1">
                      <div className="text-[11px] text-muted-foreground">
                        {hasDelta ? "Est. Total" : "Due"}
                      </div>
                      <div className="text-base font-data font-bold text-foreground">
                        {formatPeso(previewTotal)}
                      </div>
                      {hasDelta && (
                        <div className="text-[10px] font-medium text-amber-700">
                          {lostTicket ? `+${formatPeso(lostTicketFee)} lost stub` : ""}
                          {lostTicket && rawAdj !== 0 ? " • " : ""}
                          {rawAdj !== 0 ? `${rawAdj > 0 ? "+" : ""}${formatPeso(rawAdj)}` : ""}
                        </div>
                      )}
                    </div>
                  );
                })()}
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label={`View QR ticket stub for ${session.plateNumber}`}
                  onClick={() => setTicketOpen(session)}
                  className="h-10 w-10"
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  variant="destructive"
                  className="h-10"
                  disabled={isCheckingOutId === session.id}
                  onClick={() => handleTimeOut(session)}
                >
                  {isCheckingOutId === session.id && (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
                  )}
                  {isCheckingOutId === session.id ? "Settling..." : "Time-Out & Receipt"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ReceiptModal session={receiptOpen} onClose={() => setReceiptOpen(null)} />
      <TicketModal session={ticketOpen} onClose={() => setTicketOpen(null)} />
    </div>
  );
};
