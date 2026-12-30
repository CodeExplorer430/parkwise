import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { sessionsApi } from "@/lib/api";
import { parseCampusScanPayload } from "@/lib/barcode";
import { useToast } from "@/hooks/use-toast";
import {
  GateTimeInForm,
  type ScannedPassPrefill,
} from "@/components/dashboard/GateTimeInForm";
import { GateTimeOutPanel } from "@/components/dashboard/GateTimeOutPanel";
import { useHardwareScanner } from "@/components/dashboard/GateScannerDialog";
import type { PassCategory } from "@/types/parking";
import { LogIn, LogOut, QrCode, ScanBarcode } from "lucide-react";

interface GateOperationsProps {
  externalScan?: { code: string; nonce: number } | null;
  onOpenScanner?: () => void;
}

export const GateOperations = ({ externalScan, onOpenScanner }: GateOperationsProps) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [mobilePane, setMobilePane] = useState<"time-in" | "time-out">("time-in");
  const [scannedPass, setScannedPass] = useState<ScannedPassPrefill | null>(null);
  const [lookupTrigger, setLookupTrigger] = useState<{ value: string; nonce: number } | null>(null);

  const { data: activeData } = useQuery({
    queryKey: ["sessions", "parked"],
    queryFn: () => sessionsApi.list({ status: "parked" }),
  });

  const activeSessions = useMemo(() => activeData?.sessions ?? [], [activeData?.sessions]);

  const invalidateParkingData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["slots"] }),
      queryClient.invalidateQueries({ queryKey: ["sessions"] }),
      queryClient.invalidateQueries({ queryKey: ["analytics"] }),
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    ]);
  };

  const handleScannedCode = useCallback(
    (raw: string) => {
      const parsed = parseCampusScanPayload(raw);
      if (parsed.kind === "ticket" || parsed.kind === "receipt") {
        setLookupTrigger({ value: parsed.query, nonce: Date.now() });
        setMobilePane("time-out");
        toast({
          title: "Ticket scanned",
          description: `Looking up active session ${parsed.query} for Time-Out.`,
        });
        return;
      }

      const alreadyParked = activeSessions.find(
        (s) =>
          s.plateNumber.toUpperCase() === parsed.query ||
          s.referenceNumber.toUpperCase() === parsed.query ||
          (s.stickerNumber && s.stickerNumber.toUpperCase() === parsed.query)
      );
      if (alreadyParked) {
        setLookupTrigger({ value: alreadyParked.referenceNumber, nonce: Date.now() });
        setMobilePane("time-out");
        toast({
          title: "Parked vehicle matched",
          description: `${alreadyParked.plateNumber} (Bay ${alreadyParked.slotCode}) ready for Time-Out.`,
        });
        return;
      }

      if (parsed.kind === "pass") {
        const validCat: PassCategory | undefined =
          parsed.passCategory === "sticker" ||
          parsed.passCategory === "vip" ||
          parsed.passCategory === "guest"
            ? parsed.passCategory
            : parsed.stickerNumber
              ? "sticker"
              : undefined;
        setScannedPass({
          plateNumber: parsed.plateNumber || undefined,
          passCategory: validCat,
          stickerNumber: parsed.stickerNumber,
          nonce: Date.now(),
        });
        setMobilePane("time-in");
        toast({
          title: "Driver pass scanned",
          description: `Pre-filled Time-In form for ${parsed.plateNumber || parsed.stickerNumber}.`,
        });
        return;
      }

      setScannedPass({ plateNumber: parsed.query, nonce: Date.now() });
      setMobilePane("time-in");
      toast({
        title: "Code scanned",
        description: `Applied ${parsed.query} to Gate Time-In.`,
      });
    },
    [activeSessions, toast]
  );

  useHardwareScanner(true, handleScannedCode);

  useEffect(() => {
    if (!externalScan?.code) return;
    handleScannedCode(externalScan.code);
  }, [externalScan, handleScannedCode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ScanBarcode className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
          <span>
            <strong className="text-foreground">USB Barcode Wedge Ready:</strong> Scan any ticket,
            receipt, or driver QR pass anytime.
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-data">
            {activeSessions.length} Parked Now
          </Badge>
          {onOpenScanner && (
            <Button type="button" size="sm" variant="outline" onClick={onOpenScanner}>
              <QrCode className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
              Camera Scan
            </Button>
          )}
        </div>
      </div>

      {/* Mobile & Portrait Tablet Pane Switcher (< 1024px) */}
      <div className="grid grid-cols-2 gap-2 lg:hidden" role="tablist" aria-label="Gate Desk panes">
        <Button
          type="button"
          role="tab"
          aria-selected={mobilePane === "time-in"}
          variant={mobilePane === "time-in" ? "default" : "outline"}
          className="h-11 gap-1.5"
          onClick={() => setMobilePane("time-in")}
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          Gate Time-In
        </Button>
        <Button
          type="button"
          role="tab"
          aria-selected={mobilePane === "time-out"}
          variant={mobilePane === "time-out" ? "default" : "outline"}
          className="h-11 gap-1.5"
          onClick={() => setMobilePane("time-out")}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Time-Out ({activeSessions.length})
        </Button>
      </div>

      {/* Desktop & Landscape Tablet Split-Pane Grid (>= 1024px) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card
          className={`lg:col-span-5 border border-border bg-card ${
            mobilePane === "time-in" ? "block" : "hidden lg:block"
          }`}
        >
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <LogIn className="h-4 w-4 text-primary" aria-hidden="true" />
              Vehicle Entry (Time-In)
            </CardTitle>
            <CardDescription className="text-xs">
              Auto-assigns compatible BCP bay and generates printable QR / Code 128 stub
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GateTimeInForm onSuccess={invalidateParkingData} scannedPass={scannedPass} />
          </CardContent>
        </Card>

        <Card
          className={`lg:col-span-7 border border-border bg-card ${
            mobilePane === "time-out" ? "block" : "hidden lg:block"
          }`}
        >
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <LogOut className="h-4 w-4 text-primary" aria-hidden="true" />
              Active Parked &amp; Exit Settlement ({activeSessions.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Scan ticket or lookup plate/reference to calculate ₱ fee and issue official receipt
            </CardDescription>
          </CardHeader>
          <CardContent>
            <GateTimeOutPanel
              activeSessions={activeSessions}
              onSuccess={invalidateParkingData}
              externalQuery={lookupTrigger}
              onOpenScanner={onOpenScanner}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
