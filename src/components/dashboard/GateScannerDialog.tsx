import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Camera, CameraOff, ScanBarcode } from "lucide-react";

interface NativeBarcodeDetector {
  detect: (source: HTMLVideoElement | HTMLCanvasElement) => Promise<Array<{ rawValue: string }>>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => NativeBarcodeDetector;
  }
}

interface GateScannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onScan: (rawCode: string) => void;
}

export const GateScannerDialog = ({ open, onOpenChange, onScan }: GateScannerDialogProps) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [manualCode, setManualCode] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setCameraActive(false);
      setCameraError(null);
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let rafId = 0;

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera API unavailable in this browser. Use a USB scanner or type code below.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        setCameraActive(true);

        const detector = window.BarcodeDetector
          ? new window.BarcodeDetector({
              formats: ["qr_code", "code_128", "code_39", "ean_13"],
            })
          : null;

        const tick = async () => {
          if (cancelled || !videoRef.current) return;
          const v = videoRef.current;
          if (v.readyState >= 2 && v.videoWidth > 0) {
            try {
              if (detector) {
                const hits = await detector.detect(v);
                if (hits[0]?.rawValue) {
                  onScan(hits[0].rawValue);
                  onOpenChange(false);
                  return;
                }
              }
              const canvas = canvasRef.current;
              if (canvas) {
                canvas.width = v.videoWidth;
                canvas.height = v.videoHeight;
                const ctx = canvas.getContext("2d", { willReadFrequently: true });
                if (ctx) {
                  ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
                  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
                  const decoded = jsQR(img.data, img.width, img.height, {
                    inversionAttempts: "dontInvert",
                  });
                  if (decoded?.data) {
                    onScan(decoded.data);
                    onOpenChange(false);
                    return;
                  }
                }
              }
            } catch {
              // ignore transient frame decode error
            }
          }
          rafId = window.requestAnimationFrame(() => void tick());
        };
        rafId = window.requestAnimationFrame(() => void tick());
      } catch {
        setCameraError(
          "Camera permission denied or no camera detected. You can still scan with a USB barcode gun or enter the code manually."
        );
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [open, onScan, onOpenChange]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    onScan(manualCode.trim());
    setManualCode("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScanBarcode className="h-5 w-5 text-primary" aria-hidden="true" />
            Gate QR &amp; Barcode Scanner
          </DialogTitle>
          <DialogDescription>
            Point tablet/phone camera at a BCP Entry Ticket, Receipt, or Digital Driver Pass — or
            use a USB handheld barcode scanner.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-muted flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`h-full w-full object-cover ${cameraActive ? "block" : "hidden"}`}
            />
            <canvas ref={canvasRef} className="hidden" />
            {!cameraActive && (
              <div className="p-4 text-center space-y-2 text-xs text-muted-foreground">
                {cameraError ? (
                  <>
                    <CameraOff className="h-8 w-8 mx-auto text-muted-foreground" aria-hidden="true" />
                    <p>{cameraError}</p>
                  </>
                ) : (
                  <>
                    <Camera className="h-8 w-8 mx-auto text-primary animate-pulse" aria-hidden="true" />
                    <p>Initializing camera feed...</p>
                  </>
                )}
              </div>
            )}
            {cameraActive && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-6 rounded-lg border-2 border-white/80"
              />
            )}
          </div>

          <form onSubmit={handleManualSubmit} className="space-y-2">
            <Label htmlFor="scanner-manual-input" className="text-xs">
              USB Scanner / Manual Ticket, Sticker, or Plate Entry
            </Label>
            <div className="flex gap-2">
              <Input
                id="scanner-manual-input"
                className="font-data uppercase"
                placeholder="BCP-20261230-XXXX or NGA-4821"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
              />
              <Button type="submit">Apply</Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/**
 * Listens for rapid keyboard-wedge bursts (<60ms inter-key) from USB/Bluetooth barcode guns.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useHardwareScanner(enabled: boolean, onScan: (code: string) => void) {
  useEffect(() => {
    if (!enabled) return;
    let buffer = "";
    let lastTime = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const now = Date.now();
      if (now - lastTime > 80) {
        buffer = "";
      }
      lastTime = now;

      if (e.key === "Enter") {
        if (buffer.length >= 6) {
          e.preventDefault();
          onScan(buffer);
        }
        buffer = "";
        return;
      }

      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        buffer += e.key;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, onScan]);
}
