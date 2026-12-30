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
import { buildTicketQrPayload } from "@/lib/barcode";
import { getPassCategoryLabel, getZoneLabel } from "@/lib/formatters";
import type { ParkingSession } from "@/types/parking";
import { Printer } from "lucide-react";

interface TicketModalProps {
  session: ParkingSession | null;
  onClose: () => void;
}

export const TicketModal = ({ session, onClose }: TicketModalProps) => {
  const [thermalMode, setThermalMode] = useState(true);
  if (!session) return null;

  const qrPayload = buildTicketQrPayload(
    session.referenceNumber,
    session.plateNumber,
    session.slotCode
  );

  return (
    <Dialog open={Boolean(session)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={thermalMode ? "sm:max-w-sm print-thermal-80mm" : "sm:max-w-md"}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <img src="/bcp-logo.png" alt="BCP Seal" className="h-7 w-auto object-contain" />
            <span>Campus Gate Entry Claim Stub</span>
          </DialogTitle>
          <DialogDescription>
            Present this QR or barcode to the gate attendant upon exit.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3 text-sm">
          <div className="flex flex-col items-center gap-2 pb-2 border-b border-border">
            <QrCodeGraphic
              value={qrPayload}
              size={128}
              label={`Entry ticket QR for ${session.referenceNumber}`}
            />
            <div className="text-center">
              <div className="font-data text-base font-bold text-foreground">
                {session.referenceNumber}
              </div>
              <div className="text-xs text-muted-foreground">
                Bay <strong className="font-data text-foreground">{session.slotCode}</strong> •{" "}
                {getZoneLabel(session.zone)}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Plate Number</span>
              <span className="font-data font-bold text-foreground">{session.plateNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Vehicle Class</span>
              <span className="text-foreground">{session.vehicleTypeName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Entry Pass</span>
              <span className="text-foreground">{getPassCategoryLabel(session.passCategory)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Time-In</span>
              <span className="font-data text-foreground">{session.entryTime}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Free Drop-Off Grace</span>
              <span className="font-data text-foreground">{session.graceMinutes} mins</span>
            </div>
          </div>

          <div className="pt-2 border-t border-border">
            <BarcodeSvg value={session.referenceNumber} height={38} />
          </div>
        </div>

        <DialogFooter className="no-print flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setThermalMode((prev) => !prev)}
          >
            Print Size: {thermalMode ? "80mm Thermal" : "Standard A4"}
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button type="button" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Print Stub
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
