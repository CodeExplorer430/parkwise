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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { playAlert, playScanSuccess } from "@/lib/sound";
import { Camera, CameraOff, ImageUp, ScanBarcode } from "lucide-react";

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
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [manualCode, setManualCode] = useState("");
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("default");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [decodeStatus, setDecodeStatus] = useState<string | null>(null);

  const completeScan = (value: string) => {
    playScanSuccess();
    onScan(value);
    onOpenChange(false);
  };

  useEffect(() => {
    if (!open) {
      setCameraActive(false);
      setCameraError(null);
      setDecodeStatus(null);
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let rafId = 0;

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "Camera API unavailable. Upload a QR screenshot below, use a USB barcode gun, or enter the code manually."
        );
        return;
      }
      try {
        const videoConstraint: MediaTrackConstraints =
          selectedDeviceId !== "default"
            ? { deviceId: { exact: selectedDeviceId } }
            : { facingMode: { ideal: "environment" } };
        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraint,
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        if (navigator.mediaDevices.enumerateDevices) {
          const all = await navigator.mediaDevices.enumerateDevices();
          if (!cancelled) {
            setDevices(all.filter((d) => d.kind === "videoinput"));
          }
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        setCameraActive(true);
        setCameraError(null);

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
                  completeScan(hits[0].rawValue);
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
                    inversionAttempts: "attemptBoth",
                  });
                  if (decoded?.data) {
                    completeScan(decoded.data);
                    return;
                  }
                }
              }
            } catch {
              // ignore transient decode frame error
            }
          }
          rafId = window.requestAnimationFrame(() => void tick());
        };
        rafId = window.requestAnimationFrame(() => void tick());
      } catch {
        setCameraError(
          "Camera permission denied or no camera detected. Use Image QR Upload, USB scanner, or manual entry below."
        );
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selectedDeviceId]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setDecodeStatus("Decoding uploaded QR image...");
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = canvasRef.current ?? document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.drawImage(bitmap, 0, 0);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(img.data, img.width, img.height, { inversionAttempts: "attemptBoth" });
      if (decoded?.data) {
        completeScan(decoded.data);
        return;
      }
      playAlert();
      setDecodeStatus("No QR code found in that image. Try cropping closer to the QR square.");
    } catch {
      playAlert();
      setDecodeStatus("Could not read that image file.");
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    completeScan(manualCode.trim());
    setManualCode("");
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
            Scan using tablet/webcam, upload a QR screenshot, or fire a USB barcode gun.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5">
          {devices.length > 1 && (
            <div className="space-y-1">
              <Label htmlFor="scanner-camera-select" className="text-xs">
                Active Camera Device
              </Label>
              <Select value={selectedDeviceId} onValueChange={setSelectedDeviceId}>
                <SelectTrigger id="scanner-camera-select" className="h-9 text-xs">
                  <SelectValue placeholder="Choose camera" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default (Rear / Environment)</SelectItem>
                  {devices.map((d, idx) => (
                    <SelectItem key={d.deviceId || idx} value={d.deviceId || `cam-${idx}`}>
                      {d.label || `Camera ${idx + 1}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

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
                className="pointer-events-none absolute inset-6 rounded-lg border-2 border-white/85 overflow-hidden"
              >
                <div className="h-0.5 w-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse mt-1/2" />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleImageUpload(e)}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImageUp className="h-4 w-4 mr-1.5" aria-hidden="true" />
              Decode QR from Image / Screenshot
            </Button>
          </div>

          {decodeStatus && (
            <p role="status" className="text-xs text-muted-foreground text-center">
              {decodeStatus}
            </p>
          )}

          <form onSubmit={handleManualSubmit} className="space-y-1.5">
            <Label htmlFor="scanner-manual-input" className="text-xs">
              USB Scanner / Manual Ticket, Reservation, Sticker, or Plate
            </Label>
            <div className="flex gap-2">
              <Input
                id="scanner-manual-input"
                className="font-data uppercase"
                placeholder="BCP-..., RES-..., or NGA-4821"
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
          playScanSuccess();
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
