import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  buildEscPosCommands,
  downloadEscPosSpool,
  formatEscPosTranscript,
  printEscPosWebSerial,
  type PaperFormat,
  type SlipDocument,
} from "@/lib/escpos";
import { buildIsolatedSlipHtml, printSlipIsolated } from "@/lib/printSlip";
import { playAlert, playPrintFeed } from "@/lib/sound";
import { useToast } from "@/hooks/use-toast";
import { Download, Loader2, Printer, Terminal, Usb } from "lucide-react";

interface PrinterSimulatorModalProps {
  document: SlipDocument | null;
  onClose: () => void;
}

export const PrinterSimulatorModal = ({
  document: initialDoc,
  onClose,
}: PrinterSimulatorModalProps) => {
  const { toast } = useToast();
  const [format, setFormat] = useState<PaperFormat>(initialDoc?.paperFormat ?? "80mm");
  const [showEscPos, setShowEscPos] = useState(false);
  const [previewHtml, setPreviewHtml] = useState("");
  const [isFeeding, setIsFeeding] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    if (initialDoc) setFormat(initialDoc.paperFormat);
  }, [initialDoc]);

  const activeDoc: SlipDocument | null = initialDoc
    ? { ...initialDoc, paperFormat: format }
    : null;

  useEffect(() => {
    if (!activeDoc) return;
    let mounted = true;
    const render = async () => {
      const qr = activeDoc.qrPayload
        ? await QRCode.toDataURL(activeDoc.qrPayload, {
            errorCorrectionLevel: "M",
            margin: 1,
            width: 260,
            color: { dark: "#000000", light: "#FFFFFF" },
          })
        : null;
      if (mounted) {
        setPreviewHtml(buildIsolatedSlipHtml(activeDoc, qr));
      }
    };
    void render();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialDoc, format]);

  if (!activeDoc) return null;

  const byteCount = buildEscPosCommands(activeDoc).length;
  const previewWidthClass =
    format === "58mm" ? "w-[235px]" : format === "80mm" ? "w-[310px]" : "w-full max-w-[540px]";

  const triggerSimulatedFeed = () => {
    setIsFeeding(true);
    playPrintFeed();
    window.setTimeout(() => setIsFeeding(false), 650);
  };

  const handleOsPrint = async () => {
    setIsPrinting(true);
    try {
      await printSlipIsolated(activeDoc);
      toast({
        title: "Sent to isolated print spooler",
        description: `Formatted cleanly for ${format.toUpperCase()} with zero page bleed-through.`,
      });
    } catch {
      playAlert();
      toast({ title: "Print failed", variant: "destructive" });
    } finally {
      setIsPrinting(false);
    }
  };

  const handleWebSerial = async () => {
    try {
      await printEscPosWebSerial(activeDoc);
      playPrintFeed();
      toast({ title: "ESC/POS sent over WebSerial", description: `${byteCount} bytes transmitted.` });
    } catch (err) {
      playAlert();
      toast({
        title: "Direct WebSerial unavailable",
        description: err instanceof Error ? err.message : "Use OS Print or download .escpos.bin.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={Boolean(activeDoc)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90dvh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Printer className="h-5 w-5 text-primary" aria-hidden="true" />
            Virtual Thermal &amp; Office Printer Simulator
          </DialogTitle>
          <DialogDescription>
            Exact isolated output preview (zero dashboard or modal backdrop bleed). Switch paper
            roll widths or inspect ESC/POS commands.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border">
          <div className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40" role="group" aria-label="Paper format">
            {(["58mm", "80mm", "a4"] as PaperFormat[]).map((pf) => (
              <Button
                key={pf}
                type="button"
                size="sm"
                variant={format === pf ? "default" : "ghost"}
                className="h-8 uppercase text-xs"
                onClick={() => {
                  setFormat(pf);
                  triggerSimulatedFeed();
                }}
              >
                {pf === "a4" ? "A4 Office" : `${pf} Thermal`}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className="font-data text-[11px]">
              ESC/POS {byteCount} B
            </Badge>
            <Button
              type="button"
              size="sm"
              variant={showEscPos ? "secondary" : "outline"}
              className="h-8 text-xs"
              onClick={() => setShowEscPos((v) => !v)}
            >
              <Terminal className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
              {showEscPos ? "Visual Roll" : "ESC/POS"}
            </Button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto rounded-lg bg-slate-200/70 border border-border p-4 flex justify-center">
          {showEscPos ? (
            <pre className="w-full rounded-md bg-slate-950 text-emerald-300 p-4 text-xs font-data overflow-x-auto leading-relaxed">
              {formatEscPosTranscript(activeDoc)}
            </pre>
          ) : (
            <div
              className={`${previewWidthClass} transition-all duration-300 ${
                isFeeding ? "translate-y-2 opacity-80" : "translate-y-0 opacity-100"
              }`}
            >
              {format !== "a4" && (
                <div className="h-3 rounded-t-md bg-slate-800 flex items-center justify-center">
                  <div className="w-16 h-1 rounded-full bg-slate-600" />
                </div>
              )}
              <iframe
                title="Isolated print preview"
                srcDoc={previewHtml}
                className="w-full h-[420px] bg-white shadow-md border-x border-b border-slate-300"
              />
            </div>
          )}
        </div>

        <DialogFooter className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => downloadEscPosSpool(activeDoc)}
            >
              <Download className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              .bin Spool
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => void handleWebSerial()}>
              <Usb className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              WebSerial POS
            </Button>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
            <Button type="button" disabled={isPrinting} onClick={() => void handleOsPrint()}>
              {isPrinting ? (
                <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />
              ) : (
                <Printer className="h-4 w-4 mr-1.5" aria-hidden="true" />
              )}
              Print ({format.toUpperCase()})
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
