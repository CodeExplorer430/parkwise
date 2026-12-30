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
import { buildVehiclePassQrPayload } from "@/lib/barcode";
import { getPassCategoryLabel } from "@/lib/formatters";
import type { Vehicle } from "@/types/parking";
import { Printer } from "lucide-react";

interface DigitalPassModalProps {
  vehicle: Vehicle | null;
  onClose: () => void;
}

export const DigitalPassModal = ({ vehicle, onClose }: DigitalPassModalProps) => {
  if (!vehicle) return null;

  const qrPayload = buildVehiclePassQrPayload(
    vehicle.plateNumber,
    vehicle.passCategory,
    vehicle.stickerNumber
  );
  const barcodeValue = vehicle.stickerNumber || vehicle.plateNumber;

  return (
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
          <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-wider opacity-85">
                Bestlink College — MV Campus
              </div>
              <div className="font-data text-lg font-bold">{vehicle.plateNumber}</div>
            </div>
            <Badge variant="secondary" className="text-xs">
              {getPassCategoryLabel(vehicle.passCategory)}
            </Badge>
          </div>

          <div className="p-4 flex flex-col items-center gap-3">
            <QrCodeGraphic
              value={qrPayload}
              size={140}
              label={`Digital campus pass QR for ${vehicle.plateNumber}`}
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

        <DialogFooter className="no-print gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button type="button" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-1.5" aria-hidden="true" />
            Print Pass
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
