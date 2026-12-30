import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatDuration, formatPeso, getPassCategoryLabel, getZoneLabel } from "@/lib/formatters";
import type { ParkingSession } from "@/types/parking";
import { Printer } from "lucide-react";

interface ReceiptModalProps {
  session: ParkingSession | null;
  onClose: () => void;
}

export const ReceiptModal = ({ session, onClose }: ReceiptModalProps) => {
  if (!session) return null;

  return (
    <Dialog open={Boolean(session)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5">
            <img src="/bcp-logo.png" alt="BCP Seal" className="h-7 w-7 object-contain" />
            <span>Official Campus Parking Receipt</span>
          </DialogTitle>
          <DialogDescription>
            Bestlink College of the Philippines — Millionaire&apos;s Village Campus
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Official Receipt #</span>
            <span className="font-data font-bold">{session.receiptNumber ?? "PENDING"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Ticket Reference #</span>
            <span className="font-data">{session.referenceNumber}</span>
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
        </div>

        <DialogFooter className="no-print gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button type="button" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-1.5" aria-hidden="true" />
            Print Receipt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
