import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BarcodeSvg, QrCodeGraphic } from "@/components/dashboard/CodeGraphic";
import { PrinterSimulatorModal } from "@/components/dashboard/PrinterSimulatorModal";
import { buildReceiptQrPayload } from "@/lib/barcode";
import type { PaperFormat, SlipDocument } from "@/lib/escpos";
import { printSlipIsolated } from "@/lib/printSlip";
import { formatDuration, formatPeso, getPassCategoryLabel, getZoneLabel } from "@/lib/formatters";
import { useAuth } from "@/lib/auth";
import type { ParkingSession } from "@/types/parking";
import { Eye, Loader2, Printer } from "lucide-react";

interface ReceiptModalProps {
  session: ParkingSession | null;
  onClose: () => void;
}

export const ReceiptModal = ({ session, onClose }: ReceiptModalProps) => {
  const { user } = useAuth();
  const isStaff = user?.role === "admin" || user?.role === "attendant";
  const [format, setFormat] = useState<PaperFormat>(isStaff ? "80mm" : "a4");
  const [simDoc, setSimDoc] = useState<SlipDocument | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  if (!session) return null;

  const effectiveFormat: PaperFormat = isStaff ? format : "a4";

  const receiptCode = session.receiptNumber ?? session.referenceNumber;
  const qrPayload = buildReceiptQrPayload(
    receiptCode,
    session.referenceNumber,
    session.plateNumber,
    session.amountDue
  );

  const slipRows = [
    { label: "Ticket Ref #", value: session.referenceNumber },
    { label: "Plate Number", value: session.plateNumber, bold: true },
    { label: "Bay & Zone", value: `${session.slotCode} (${getZoneLabel(session.zone)})` },
    { label: "Pass Category", value: getPassCategoryLabel(session.passCategory) },
    { label: "Time-In (PHT)", value: session.entryTime },
    { label: "Time-Out (PHT)", value: session.exitTime ?? "—" },
    { label: "Duration", value: formatDuration(session.durationMinutes) },
    {
      label: "Payment Tender",
      value: `${session.paymentMethod.toUpperCase()} (${session.paymentStatus.toUpperCase()})`,
    },
  ];
  if (session.manualAdjustment !== 0) {
    slipRows.push({
      label: "Adjustment",
      value: `${session.manualAdjustment > 0 ? "+" : ""}${formatPeso(session.manualAdjustment)}`,
    });
    if (session.adjustmentReason) {
      slipRows.push({ label: "Audit Reason", value: session.adjustmentReason });
    }
  }

  const slipDoc: SlipDocument = {
    title: "Official Campus Parking Receipt",
    subtitle: "Bestlink College of the Philippines — MV Campus",
    paperFormat: effectiveFormat,
    docNumber: receiptCode,
    badgeText: session.paymentStatus.toUpperCase(),
    rows: slipRows,
    highlight: { label: "Total Settled", value: formatPeso(session.amountDue) },
    qrPayload,
    barcodeValue: receiptCode,
    footerLines: ["Thank you for parking safely at BCP Millionaire's Village Campus."],
  };

  const handlePrint = async () => {
    setIsPrinting(true);
    try {
      await printSlipIsolated(slipDoc);
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <>
      <Dialog open={Boolean(session)} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5">
              <img src="/bcp-logo.png" alt="BCP Seal" className="h-7 w-auto object-contain" />
              <span>Official Campus Parking Receipt</span>
            </DialogTitle>
            <DialogDescription>
              Bestlink College of the Philippines — Millionaire&apos;s Village Campus
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-3 pb-2 border-b border-border">
              <div className="space-y-0.5 text-xs">
                <div className="text-muted-foreground">Official Receipt #</div>
                <div className="font-data text-sm font-bold text-foreground">{receiptCode}</div>
                <div className="text-muted-foreground pt-1">Ticket Ref #</div>
                <div className="font-data text-foreground">{session.referenceNumber}</div>
              </div>
              <QrCodeGraphic
                value={qrPayload}
                size={84}
                label={`Official receipt verification QR for ${receiptCode}`}
                zoomTitle="Official Campus Parking Receipt"
                zoomSubtitle={`Plate ${session.plateNumber} • Settled ${formatPeso(session.amountDue)}`}
                zoomBadge={receiptCode}
              />
            </div>

            <div className="flex justify-between">
              <span className="text-muted-foreground">Plate Number</span>
              <span className="font-data font-semibold">{session.plateNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Vehicle &amp; Bay</span>
              <span>
                {session.slotCode} ({getZoneLabel(session.zone)})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Pass Category</span>
              <span>{getPassCategoryLabel(session.passCategory)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Time-In (PHT)</span>
              <span className="font-data text-xs">{session.entryTime}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Time-Out (PHT)</span>
              <span className="font-data text-xs">{session.exitTime ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Duration</span>
              <span className="font-data">{formatDuration(session.durationMinutes)}</span>
            </div>
            {session.manualAdjustment !== 0 && (
              <div className="pt-2 border-t border-border space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Adjustment / Fee Note</span>
                  <span className="font-data font-semibold">
                    {session.manualAdjustment > 0 ? "+" : ""}
                    {formatPeso(session.manualAdjustment)}
                  </span>
                </div>
                {session.adjustmentReason && (
                  <p className="text-xs text-muted-foreground">Reason: {session.adjustmentReason}</p>
                )}
              </div>
            )}
            <div className="pt-2.5 border-t border-border flex items-center justify-between text-base">
              <span className="font-semibold">Total Settled</span>
              <span className="font-data font-bold text-primary">
                {formatPeso(session.amountDue)}
              </span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Payment Method</span>
              <span className="uppercase font-medium">
                {session.paymentMethod} ({session.paymentStatus})
              </span>
            </div>
            <div className="pt-2 border-t border-border">
              <BarcodeSvg value={receiptCode} height={36} />
            </div>
          </div>

          {isStaff && (
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-md border border-border p-0.5 bg-muted/40">
                {(["58mm", "80mm", "a4"] as PaperFormat[]).map((pf) => (
                  <Button
                    key={pf}
                    type="button"
                    size="sm"
                    variant={format === pf ? "default" : "ghost"}
                    className="h-7 px-2 text-xs uppercase"
                    onClick={() => setFormat(pf)}
                  >
                    {pf}
                  </Button>
                ))}
              </div>
              <Button type="button" size="sm" variant="outline" onClick={() => setSimDoc(slipDoc)}>
                <Eye className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
                Simulate Printer
              </Button>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button type="button" disabled={isPrinting} onClick={() => void handlePrint()}>
              {isPrinting ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
              ) : (
                <Printer className="h-4 w-4 mr-1.5" aria-hidden="true" />
              )}
              {isStaff ? `Print (${effectiveFormat.toUpperCase()})` : "Print / Save PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {isStaff && <PrinterSimulatorModal document={simDoc} onClose={() => setSimDoc(null)} />}
    </>
  );
};
