import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BarcodeSvg, QrCodeGraphic } from "@/components/dashboard/CodeGraphic";
import { PrinterSimulatorModal } from "@/components/dashboard/PrinterSimulatorModal";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { buildVehiclePassQrPayload } from "@/lib/barcode";
import type { PaperFormat, SlipDocument } from "@/lib/escpos";
import { printSlipIsolated } from "@/lib/printSlip";
import { getPassCategoryLabel } from "@/lib/formatters";
import { useAuth } from "@/lib/auth";
import type { Vehicle } from "@/types/parking";
import { Eye, Loader2, Printer } from "lucide-react";

interface DigitalPassModalProps {
  vehicle: Vehicle | null;
  onClose: () => void;
}

export const DigitalPassModal = ({ vehicle, onClose }: DigitalPassModalProps) => {
  const { user } = useAuth();
  const isStaff = user?.role === "admin" || user?.role === "attendant";
  const [format, setFormat] = useState<PaperFormat>(isStaff ? "80mm" : "a4");
  const [simDoc, setSimDoc] = useState<SlipDocument | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  if (!vehicle) return null;

  const effectiveFormat: PaperFormat = isStaff ? format : "a4";

  const qrPayload = buildVehiclePassQrPayload(
    vehicle.plateNumber,
    vehicle.passCategory,
    vehicle.stickerNumber
  );
  const barcodeValue = vehicle.stickerNumber || vehicle.plateNumber;

  const slipDoc: SlipDocument = {
    title: "Digital BCP Campus Parking Pass",
    subtitle: "Bestlink College of the Philippines — MV Campus",
    paperFormat: effectiveFormat,
    docNumber: vehicle.plateNumber,
    badgeText: getPassCategoryLabel(vehicle.passCategory),
    rows: [
      { label: "Driver / Owner", value: vehicle.ownerName, bold: true },
      { label: "Vehicle", value: `${vehicle.brand} ${vehicle.model} (${vehicle.color})` },
      { label: "Category", value: vehicle.vehicleTypeName },
      ...(vehicle.stickerNumber ? [{ label: "BCP Sticker #", value: vehicle.stickerNumber }] : []),
    ],
    qrPayload,
    barcodeValue,
    footerLines: ["Show at BCP Main Gate for 1-second scan check-in."],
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
      <Dialog open={Boolean(vehicle)} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <img src="/bcp-logo.png" alt="BCP Seal" className="h-7 w-auto object-contain" />
              <span>Digital BCP Parking Pass</span>
            </DialogTitle>
            <DialogDescription>
              Show this scannable pass at BCP Millionaire&apos;s Village main gate for 1-second
              check-in.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserAvatar
                  fullName={vehicle.ownerName}
                  avatarUrl={vehicle.ownerAvatarUrl}
                  size="md"
                  className="border-primary-foreground/30"
                />
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-wider opacity-85 truncate">
                    Bestlink College — MV Campus
                  </div>
                  <div className="font-data text-lg font-bold">{vehicle.plateNumber}</div>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs shrink-0">
                {getPassCategoryLabel(vehicle.passCategory)}
              </Badge>
            </div>

            <div className="p-4 flex flex-col items-center gap-3">
              <QrCodeGraphic
                value={qrPayload}
                size={140}
                label={`Digital campus pass QR for ${vehicle.plateNumber}`}
                zoomTitle="Digital BCP Parking Pass"
                zoomSubtitle={`${vehicle.ownerName} • ${getPassCategoryLabel(vehicle.passCategory)}`}
                zoomBadge={vehicle.plateNumber}
                showZoomButton
              />

              <div className="w-full space-y-1 text-xs border-t border-border pt-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Driver / Owner</span>
                  <span className="font-semibold text-foreground">{vehicle.ownerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Vehicle</span>
                  <span className="text-foreground">
                    {vehicle.brand} {vehicle.model} ({vehicle.color})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Category</span>
                  <span className="text-foreground">{vehicle.vehicleTypeName}</span>
                </div>
                {vehicle.stickerNumber && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">BCP Sticker #</span>
                    <span className="font-data font-semibold text-foreground">
                      {vehicle.stickerNumber}
                    </span>
                  </div>
                )}
              </div>

              <div className="w-full pt-2 border-t border-border">
                <BarcodeSvg value={barcodeValue} height={36} />
              </div>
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
              {isStaff ? `Print Pass (${effectiveFormat.toUpperCase()})` : "Print / Save PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {isStaff && <PrinterSimulatorModal document={simDoc} onClose={() => setSimDoc(null)} />}
    </>
  );
};
