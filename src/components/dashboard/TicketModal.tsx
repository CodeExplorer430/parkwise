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
import { buildTicketQrPayload } from "@/lib/barcode";
import type { PaperFormat, SlipDocument } from "@/lib/escpos";
import { printSlipIsolated } from "@/lib/printSlip";
import { getPassCategoryLabel, getZoneLabel } from "@/lib/formatters";
import { useAuth } from "@/lib/auth";
import type { ParkingSession } from "@/types/parking";
import { Eye, Loader2, Printer } from "lucide-react";

interface TicketModalProps {
  session: ParkingSession | null;
  onClose: () => void;
}

export const TicketModal = ({ session, onClose }: TicketModalProps) => {
  const { user } = useAuth();
  const isStaff = user?.role === "admin" || user?.role === "attendant";
  const [format, setFormat] = useState<PaperFormat>(isStaff ? "80mm" : "a4");
  const [simDoc, setSimDoc] = useState<SlipDocument | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  if (!session) return null;

  const effectiveFormat: PaperFormat = isStaff ? format : "a4";

  const qrPayload = buildTicketQrPayload(
    session.referenceNumber,
    session.plateNumber,
    session.slotCode
  );

  const slipDoc: SlipDocument = {
    title: "Campus Gate Entry Claim Stub",
    subtitle: "Bestlink College of the Philippines — MV Campus",
    paperFormat: effectiveFormat,
    docNumber: session.referenceNumber,
    badgeText: `BAY ${session.slotCode}`,
    rows: [
      { label: "Plate Number", value: session.plateNumber, bold: true },
      { label: "Bay & Zone", value: `${session.slotCode} (${getZoneLabel(session.zone)})` },
      { label: "Vehicle Class", value: session.vehicleTypeName },
      { label: "Entry Pass", value: getPassCategoryLabel(session.passCategory) },
      { label: "Time-In (PHT)", value: session.entryTime },
      { label: "Free Grace", value: `${session.graceMinutes} mins` },
    ],
    qrPayload,
    barcodeValue: session.referenceNumber,
    footerLines: [
      "Present this QR or barcode at exit gate.",
      "Lost stub incurs ₱50.00 replacement fee.",
    ],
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
      <Dialog open={Boolean(session)} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <img src="/bcp-logo.png" alt="BCP Seal" className="h-7 w-auto object-contain" />
              <span>Campus Gate Entry Claim Stub</span>
            </DialogTitle>
            <DialogDescription>
              {isStaff
                ? "Isolated thermal/office printing — zero modal overlay or page bleed."
                : "Show this QR code at BCP Millionaire's Village exit gate (tap QR to zoom on mobile)."}
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3 text-sm">
            <div className="flex flex-col items-center gap-2 pb-2 border-b border-border">
              <QrCodeGraphic
                value={qrPayload}
                size={128}
                label={`Entry ticket QR for ${session.referenceNumber}`}
                zoomTitle="Campus Gate Entry Claim Stub"
                zoomSubtitle={`Plate ${session.plateNumber} • Bay ${session.slotCode}`}
                zoomBadge={session.referenceNumber}
                showZoomButton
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
                <span className="text-muted-foreground">Time-In (PHT)</span>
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
                Simulate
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
              {isStaff ? `Print Stub (${effectiveFormat.toUpperCase()})` : "Print / Save PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {isStaff && <PrinterSimulatorModal document={simDoc} onClose={() => setSimDoc(null)} />}
    </>
  );
};
