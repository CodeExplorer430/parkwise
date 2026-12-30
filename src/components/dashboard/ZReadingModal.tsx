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
import { PrinterSimulatorModal } from "@/components/dashboard/PrinterSimulatorModal";
import type { PaperFormat, SlipDocument } from "@/lib/escpos";
import { printSlipIsolated } from "@/lib/printSlip";
import { formatPeso } from "@/lib/formatters";
import { useAuth } from "@/lib/auth";
import type { AnalyticsPayload, ReportPeriod } from "@/types/parking";
import { Eye, Loader2, Printer } from "lucide-react";

interface ZReadingModalProps {
  open: boolean;
  onClose: () => void;
  period: ReportPeriod;
  analytics?: AnalyticsPayload;
}

export const ZReadingModal = ({ open, onClose, period, analytics }: ZReadingModalProps) => {
  const { user } = useAuth();
  const [format, setFormat] = useState<PaperFormat>("80mm");
  const [simDoc, setSimDoc] = useState<SlipDocument | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  if (!analytics) return null;

  const pb = analytics.paymentBreakdown;
  const nowStr = new Date().toLocaleString("en-PH", { timeZone: "Asia/Manila" });
  const zDocNum = `ZR-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${period.slice(0, 1).toUpperCase()}`;

  const slipDoc: SlipDocument = {
    title: `Shift Closing Z-Reading (${period.toUpperCase()})`,
    subtitle: "Bestlink College — Millionaire's Village Campus",
    paperFormat: format,
    docNumber: zDocNum,
    badgeText: `${period.toUpperCase()} AUDIT`,
    rows: [
      { label: "Generated (PHT)", value: nowStr },
      { label: "Prepared By", value: user?.fullName ?? "Campus Admin" },
      { label: "Cash Drawer", value: formatPeso(pb?.cash ?? 0), bold: true },
      { label: "GCash Tender", value: formatPeso(pb?.gcash ?? 0) },
      { label: "Maya Tender", value: formatPeso(pb?.maya ?? 0) },
      { label: "Exempt / Grace", value: `${pb?.exemptCount ?? 0} pass(es)` },
      { label: "Adjustments", value: formatPeso(pb?.adjustmentsTotal ?? 0) },
      { label: "Completed Exits", value: String(pb?.completedCount ?? 0) },
      { label: "Still Parked", value: `${analytics.kpis.activeVehicles} vehicles` },
      { label: "Campus Occupancy", value: `${analytics.kpis.occupancyRate}%` },
    ],
    highlight: {
      label: "Total Period Net",
      value: formatPeso(analytics.kpis.periodRevenue),
    },
    barcodeValue: zDocNum,
    signatureLines: ["Gate Attendant / Cashier", "Campus Treasury / Security Officer"],
    footerLines: ["Official ParkWise Z-Reading • Keep for Campus Audit"],
  };

  const handleDirectPrint = async () => {
    setIsPrinting(true);
    try {
      await printSlipIsolated(slipDoc);
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Shift Closing Z-Reading ({period.toUpperCase()})</DialogTitle>
            <DialogDescription>
              Cashier &amp; gate handover summary formatted for 58mm/80mm thermal or A4 printing.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-2 text-xs">
            {slipDoc.rows.map((r) => (
              <div key={r.label} className="flex justify-between gap-2">
                <span className="text-muted-foreground">{r.label}</span>
                <span className={`font-data ${r.bold ? "font-bold text-foreground" : "text-foreground"}`}>
                  {r.value}
                </span>
              </div>
            ))}
            <div className="pt-2 border-t border-border flex justify-between text-sm font-bold">
              <span>{slipDoc.highlight?.label}</span>
              <span className="font-data text-primary">{slipDoc.highlight?.value}</span>
            </div>
          </div>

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
              <Eye className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              Simulate Printer
            </Button>
          </div>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button type="button" disabled={isPrinting} onClick={() => void handleDirectPrint()}>
              {isPrinting ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
              ) : (
                <Printer className="h-4 w-4 mr-1.5" aria-hidden="true" />
              )}
              Print Z-Reading
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PrinterSimulatorModal document={simDoc} onClose={() => setSimDoc(null)} />
    </>
  );
};
