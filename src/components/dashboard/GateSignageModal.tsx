import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { QrCodeGraphic } from "@/components/dashboard/CodeGraphic";
import { feesApi } from "@/lib/api";
import type { SlipDocument } from "@/lib/escpos";
import { formatPeso } from "@/lib/formatters";
import { printSlipIsolated } from "@/lib/printSlip";
import { Loader2, Printer } from "lucide-react";

interface GateSignageModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const GateSignageModal = ({ open, onOpenChange }: GateSignageModalProps) => {
  const [isPrinting, setIsPrinting] = useState(false);
  const { data } = useQuery({
    queryKey: ["fees"],
    queryFn: () => feesApi.list(),
    enabled: open,
  });

  const portalUrl =
    typeof window !== "undefined" ? `${window.location.origin}/login` : "https://parkwise-bcp.vercel.app/login";
  const fees = data?.fees ?? [];
  const discounts = fees.map((f) => f.stickerDiscountPct);
  const stickerDiscountLabel =
    discounts.length === 0
      ? "50%–100% Off"
      : Math.min(...discounts) === Math.max(...discounts)
        ? `${Math.min(...discounts)}% Off`
        : `${Math.min(...discounts)}%–${Math.max(...discounts)}% Off`;

  const signageDoc: SlipDocument = {
    title: "Campus Main Gate Parking Rates & Portal",
    subtitle: "Bestlink College of the Philippines — Millionaire's Village Campus",
    paperFormat: "a4",
    docNumber: "OFFICIAL CAMPUS RATE SCHEDULE",
    badgeText: "SCAN QR TO REGISTER DIGITAL PASS",
    rows: fees.map((f) => ({
      label: `${f.vehicleTypeName} (${f.graceMinutes}m grace)`,
      value: `${formatPeso(f.baseRate)} base • +${formatPeso(f.hourlyRate)}/hr • Cap ${formatPeso(f.maxDaily)}`,
      bold: true,
    })),
    highlight: {
      label: "BCP Sticker Discount / Lost Stub Fee",
      value: `${stickerDiscountLabel} / ₱50.00 Lost Stub`,
    },
    qrPayload: portalUrl,
    footerLines: [
      "Lot 762 cor. Topaz & Sapphire St., Millionaire's Village, Brgy. San Agustin, Novaliches, QC",
      `Scan the QR above or open ${portalUrl} for Digital BCP Parking Pass & live bay availability.`,
    ],
  };

  const handlePrint = async () => {
    setIsPrinting(true);
    try {
      await printSlipIsolated(signageDoc);
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Printable A4 Campus Gate Rate Poster</DialogTitle>
          <DialogDescription>
            Isolated A4 signage for the BCP Millionaire&apos;s Village guardhouse with live rates
            and portal QR code.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="text-center space-y-1 border-b border-border pb-3">
            <div className="text-xs font-bold uppercase tracking-wider text-primary">
              Bestlink College of the Philippines — Millionaire&apos;s Village Campus
            </div>
            <div className="text-lg font-bold text-foreground">Campus Parking Rate Schedule</div>
          </div>

          <div className="flex justify-center">
            <QrCodeGraphic
              value={portalUrl}
              size={140}
              zoomTitle="ParkWise Campus Driver Portal"
              zoomSubtitle={portalUrl}
              zoomBadge="SCAN TO SIGN IN"
              showZoomButton
            />
          </div>

          <div className="space-y-1.5 text-xs border-t border-border pt-3">
            {fees.map((f) => (
              <div key={f.vehicleTypeId} className="flex items-center justify-between gap-2 py-1 border-b border-border/50 last:border-0">
                <span className="font-semibold text-foreground">
                  {f.vehicleTypeName}{" "}
                  <span className="text-muted-foreground font-normal">({f.graceMinutes}m free)</span>
                </span>
                <span className="font-data text-foreground shrink-0">
                  {formatPeso(f.baseRate)} / +{formatPeso(f.hourlyRate)}hr / Cap {formatPeso(f.maxDaily)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button type="button" disabled={isPrinting} onClick={() => void handlePrint()}>
            {isPrinting ? (
              <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
            ) : (
              <Printer className="h-4 w-4 mr-1.5" aria-hidden="true" />
            )}
            Print A4 Gate Poster
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
