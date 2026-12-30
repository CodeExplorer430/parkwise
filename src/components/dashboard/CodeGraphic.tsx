import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { encodeCode128B } from "@/lib/barcode";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download, Maximize2, Sun } from "lucide-react";

interface BarcodeSvgProps {
  value: string;
  height?: number;
  label?: string;
  className?: string;
}

export const BarcodeSvg = ({ value, height = 44, label, className = "" }: BarcodeSvgProps) => {
  const encoded = useMemo(() => encodeCode128B(value), [value]);

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <svg
        role="img"
        aria-label={label ?? `Code 128 barcode for ${encoded.text}`}
        viewBox={`0 0 ${encoded.totalWidth} ${height}`}
        className="w-full max-w-[260px] h-auto bg-white p-1.5 rounded border border-border"
        preserveAspectRatio="xMidYMid meet"
      >
        <rect x={0} y={0} width={encoded.totalWidth} height={height} fill="#ffffff" />
        {encoded.bars.map((bar, idx) => (
          <rect
            key={`${bar.x}-${idx}`}
            x={bar.x}
            y={2}
            width={bar.width}
            height={height - 4}
            fill="#0f172a"
          />
        ))}
      </svg>
      <span className="mt-1 font-data text-[11px] tracking-wider text-muted-foreground">
        {encoded.text}
      </span>
    </div>
  );
};

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

interface QrCodeGraphicProps {
  value: string;
  size?: number;
  label?: string;
  className?: string;
  zoomable?: boolean;
  zoomTitle?: string;
  zoomSubtitle?: string;
  zoomBadge?: string;
  showZoomButton?: boolean;
}

export const QrCodeGraphic = ({
  value,
  size = 132,
  label,
  className = "",
  zoomable = true,
  zoomTitle = "Campus Gate QR Code",
  zoomSubtitle,
  zoomBadge,
  showZoomButton = false,
}: QrCodeGraphicProps) => {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [zoomDataUrl, setZoomDataUrl] = useState<string>("");
  const [zoomOpen, setZoomOpen] = useState(false);
  const [wakeLocked, setWakeLocked] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: size * 2,
      color: { dark: "#0B2A5B", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  useEffect(() => {
    if (!zoomOpen) return;
    let active = true;
    let sentinel: WakeLockSentinelLike | null = null;

    QRCode.toDataURL(value, {
      errorCorrectionLevel: "H",
      margin: 2,
      width: 720,
      color: { dark: "#000000", light: "#FFFFFF" },
    })
      .then((url) => {
        if (active) setZoomDataUrl(url);
      })
      .catch(() => {
        if (active) setZoomDataUrl("");
      });

    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinelLike> };
    };
    if (nav.wakeLock) {
      nav.wakeLock
        .request("screen")
        .then((lock) => {
          if (active) {
            sentinel = lock;
            setWakeLocked(true);
          } else {
            void lock.release();
          }
        })
        .catch(() => {
          if (active) setWakeLocked(false);
        });
    }

    return () => {
      active = false;
      setWakeLocked(false);
      if (sentinel) {
        void sentinel.release();
      }
    };
  }, [zoomOpen, value]);

  const handleDownloadPng = () => {
    const src = zoomDataUrl || dataUrl;
    if (!src) return;
    const link = document.createElement("a");
    link.href = src;
    const safeName = (zoomBadge || zoomTitle).replace(/[^A-Za-z0-9_-]+/g, "-").toLowerCase();
    link.download = `parkwise-qr-${safeName}.png`;
    link.click();
  };

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded border border-border bg-muted/50 animate-pulse ${className}`}
        aria-label="Generating QR code"
      />
    );
  }

  return (
    <>
      <div className="inline-flex flex-col items-center gap-1.5">
        {zoomable ? (
          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label={`Zoom QR code for ${zoomTitle}`}
            className="group relative rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <img
              src={dataUrl}
              width={size}
              height={size}
              alt={label ?? `QR code for ${value}`}
              className={`rounded-md border border-border bg-white p-1.5 transition-transform group-hover:scale-[1.02] ${className}`}
            />
            <span className="absolute bottom-1.5 right-1.5 rounded bg-primary/90 text-primary-foreground p-1 shadow-sm opacity-90 group-hover:opacity-100">
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
            </span>
          </button>
        ) : (
          <img
            src={dataUrl}
            width={size}
            height={size}
            alt={label ?? `QR code for ${value}`}
            className={`rounded-md border border-border bg-white p-1.5 ${className}`}
          />
        )}

        {zoomable && showZoomButton && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2.5 text-xs text-primary"
            onClick={() => setZoomOpen(true)}
          >
            <Maximize2 className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
            Zoom QR (Mobile)
          </Button>
        )}
      </div>

      {zoomable && (
        <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
          <DialogContent className="max-w-[94vw] sm:max-w-md bg-white text-slate-950 border-slate-300 p-5">
            <DialogHeader className="text-center sm:text-center">
              <DialogTitle className="text-slate-950 text-lg">{zoomTitle}</DialogTitle>
              <DialogDescription className="text-slate-600 text-xs">
                {zoomSubtitle ?? "Hold phone steady 15–25 cm from BCP gate scanner."}
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col items-center gap-3 py-2">
              {zoomBadge && (
                <Badge className="bg-slate-950 text-white font-data text-sm px-3 py-1">
                  {zoomBadge}
                </Badge>
              )}

              <div className="rounded-xl bg-white p-3 border-2 border-slate-950 shadow-sm">
                <img
                  src={zoomDataUrl || dataUrl}
                  alt={`High-contrast zoomed QR for ${zoomTitle}`}
                  className="w-[min(78vw,340px)] h-[min(78vw,340px)] object-contain"
                />
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                <Sun className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                <span>
                  {wakeLocked
                    ? "Screen Wake Lock active — increase brightness for sunlight scans"
                    : "Tip: increase screen brightness for outdoor gate scanning"}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-slate-300 text-slate-900 bg-white hover:bg-slate-100"
                onClick={handleDownloadPng}
              >
                <Download className="h-4 w-4 mr-1.5" aria-hidden="true" />
                Save QR PNG
              </Button>
              <Button
                type="button"
                size="sm"
                className="bg-slate-950 text-white hover:bg-slate-800"
                onClick={() => setZoomOpen(false)}
              >
                Done
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
};
