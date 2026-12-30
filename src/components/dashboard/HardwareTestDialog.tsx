import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PrinterSimulatorModal } from "@/components/dashboard/PrinterSimulatorModal";
import { QrCodeGraphic, BarcodeSvg } from "@/components/dashboard/CodeGraphic";
import { buildTicketQrPayload } from "@/lib/barcode";
import type { PaperFormat, SlipDocument } from "@/lib/escpos";
import { printSlipIsolated } from "@/lib/printSlip";
import {
  isSoundEnabled,
  playAlert,
  playCheckIn,
  playCheckout,
  playPrintFeed,
  playScanSuccess,
  setSoundEnabled,
} from "@/lib/sound";
import { useToast } from "@/hooks/use-toast";
import { Cpu, Printer, QrCode, Volume2, VolumeX } from "lucide-react";

interface HardwareTestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenScanner?: () => void;
}

const TEST_REF = "BCP-20261230-TEST";
const TEST_QR = buildTicketQrPayload(TEST_REF, "NGA-4821", "C-02");

function buildTestSlip(paperFormat: PaperFormat): SlipDocument {
  return {
    title: "Hardware Printer Self-Test Slip",
    subtitle: "Bestlink College — Millionaire's Village Campus",
    paperFormat,
    docNumber: TEST_REF,
    badgeText: `${paperFormat.toUpperCase()} DIAGNOSTIC`,
    rows: [
      { label: "Sample Plate", value: "NGA-4821", bold: true },
      { label: "Sample Bay", value: "C-02 (Car / SUV)" },
      { label: "Printer Profile", value: paperFormat === "a4" ? "A4 Office Printer" : `${paperFormat} Thermal POS` },
      { label: "Timestamp (PHT)", value: new Date().toLocaleString("en-PH", { timeZone: "Asia/Manila" }) },
    ],
    highlight: { label: "Test Alignment", value: "OK — ZERO BLEED" },
    qrPayload: TEST_QR,
    barcodeValue: TEST_REF,
    footerLines: ["Scan QR or Barcode above to verify scanner readiness."],
  };
}

export const HardwareTestDialog = ({
  open,
  onOpenChange,
  onOpenScanner,
}: HardwareTestDialogProps) => {
  const { toast } = useToast();
  const [simDoc, setSimDoc] = useState<SlipDocument | null>(null);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());

  const hasCameraApi = typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);
  const hasNativeDetector = typeof window !== "undefined" && Boolean(window.BarcodeDetector);
  const hasWebSerial = typeof navigator !== "undefined" && "serial" in navigator;

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playCheckIn();
  };

  const runDirectPrint = async (format: PaperFormat) => {
    await printSlipIsolated(buildTestSlip(format));
    toast({
      title: `Isolated ${format.toUpperCase()} test sent`,
      description: "Verify clean white-background output with zero page chrome.",
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-primary" aria-hidden="true" />
              Gate Hardware Diagnostics &amp; Printer Simulator
            </DialogTitle>
            <DialogDescription>
              Test thermal printers (58mm/80mm), A4 office printers, camera/QR decoding, USB
              barcode wedge, and POS audio chimes.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div className="p-2.5 rounded-lg border border-border bg-muted/30">
                <div className="text-muted-foreground">Camera API</div>
                <Badge variant={hasCameraApi ? "secondary" : "destructive"} className="mt-1">
                  {hasCameraApi ? "Available" : "Unavailable"}
                </Badge>
              </div>
              <div className="p-2.5 rounded-lg border border-border bg-muted/30">
                <div className="text-muted-foreground">QR Engine</div>
                <Badge variant="secondary" className="mt-1">
                  {hasNativeDetector ? "Native + jsQR" : "jsQR Fallback"}
                </Badge>
              </div>
              <div className="p-2.5 rounded-lg border border-border bg-muted/30">
                <div className="text-muted-foreground">WebSerial POS</div>
                <Badge variant={hasWebSerial ? "secondary" : "outline"} className="mt-1">
                  {hasWebSerial ? "Supported" : "OS Spooler"}
                </Badge>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-foreground">
                    1. Thermal &amp; Office Printer Simulator
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Preview exact isolated 58mm/80mm roll or A4 sheet &amp; ESC/POS byte stream
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => setSimDoc(buildTestSlip("80mm"))}>
                  <Printer className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                  Open 80mm Simulator
                </Button>
                <Button size="sm" variant="outline" onClick={() => setSimDoc(buildTestSlip("58mm"))}>
                  58mm Mini Roll
                </Button>
                <Button size="sm" variant="outline" onClick={() => void runDirectPrint("a4")}>
                  Test A4 Print
                </Button>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-foreground">
                    2. Live Test QR &amp; Code 128B Target
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Scan this sample stub with your phone camera, tablet scanner, or USB gun
                  </p>
                </div>
                {onOpenScanner && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onOpenChange(false);
                      onOpenScanner();
                    }}
                  >
                    <QrCode className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                    Open Scanner
                  </Button>
                )}
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 py-2 bg-muted/20 rounded-lg border border-border">
                <QrCodeGraphic value={TEST_QR} size={112} label="Hardware self-test QR code" />
                <BarcodeSvg value={TEST_REF} height={38} />
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-foreground">3. POS Sound Effects</div>
                <Button size="sm" variant="outline" onClick={toggleSound}>
                  {soundOn ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" /> Sound On
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" /> Muted
                    </>
                  )}
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={playScanSuccess}>
                  Scan Beep
                </Button>
                <Button size="sm" variant="secondary" onClick={playCheckIn}>
                  Time-In Chime
                </Button>
                <Button size="sm" variant="secondary" onClick={playCheckout}>
                  Settlement Chime
                </Button>
                <Button size="sm" variant="secondary" onClick={playPrintFeed}>
                  Thermal Feed
                </Button>
                <Button size="sm" variant="secondary" onClick={playAlert}>
                  Alert Tone
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <PrinterSimulatorModal document={simDoc} onClose={() => setSimDoc(null)} />
    </>
  );
};
