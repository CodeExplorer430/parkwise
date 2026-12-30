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
import { buildReceiptQrPayload } from "@/lib/barcode";
import { formatDuration, formatPeso, getPassCategoryLabel, getZoneLabel } from "@/lib/formatters";
import type { ParkingSession } from "@/types/parking";
import { Printer } from "lucide-react";

interface ReceiptModalProps {
  session: ParkingSession | null;
  onClose: () => void;
}

export const ReceiptModal = ({ session, onClose }: ReceiptModalProps) => {
  const [thermalMode, setThermalMode] = useState(false);
  if (!session) return null;

  const receiptCode = session.receiptNumber ?? session.referenceNumber;
  const qrPayload = buildReceiptQrPayload(
    receiptCode,
    session.referenceNumber,
    session.plateNumber,
    session.amountDue
  );

  return (
    <Dialog open={Boolean(session)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={thermalMode ? "sm:max-w-sm print-thermal-80mm" : "sm:max-w-md"}>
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
            <span className="text-muted-foreground">Time-In</span>
            <span className="font-data text-xs">{session.entryTime}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Time-Out</span>
            <span className="font-data text-xs">{session.exitTime ?? "—"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Duration</span>
            <span className="font-data">{formatDuration(session.durationMinutes)}</span>
          </div>
          {session.manualAdjustment !== 0 && (
            <div className="pt-2 border-t border-border space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Admin Adjustment</span>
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

        <DialogFooter className="no-print flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setThermalMode((prev) => !prev)}
          >
            Format: {thermalMode ? "80mm Thermal" : "Standard A4"}
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button type="button" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Print Receipt
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
