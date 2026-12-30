import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { encodeCode128B } from "@/lib/barcode";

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

interface QrCodeGraphicProps {
  value: string;
  size?: number;
  label?: string;
  className?: string;
}

export const QrCodeGraphic = ({
  value,
  size = 132,
  label,
  className = "",
}: QrCodeGraphicProps) => {
  const [dataUrl, setDataUrl] = useState<string>("");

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
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={label ?? `QR code for ${value}`}
      className={`rounded-md border border-border bg-white p-1.5 ${className}`}
    />
  );
};
