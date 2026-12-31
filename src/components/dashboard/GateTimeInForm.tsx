import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TicketModal } from "@/components/dashboard/TicketModal";
import { WatchlistAlertStrip } from "@/components/dashboard/WatchlistAlertStrip";
import { useToast } from "@/hooks/use-toast";
import { useAccessibility } from "@/lib/accessibility";
import { ApiError, sessionsApi, slotsApi, typesApi, vehiclesApi, zonesApi } from "@/lib/api";
import { enqueueGateTimeIn } from "@/lib/offlineQueue";
import {
  formatPeso,
  getCompatibleZones,
  getPassCategoryLabel,
  getZoneLabel,
} from "@/lib/formatters";
import type { ParkingSession, PassCategory, Vehicle } from "@/types/parking";
import { playAlert, playCheckIn } from "@/lib/sound";
import { CheckCircle2, Loader2, Printer, Sparkles } from "lucide-react";

export interface ScannedPassPrefill {
  plateNumber?: string;
  passCategory?: PassCategory;
  stickerNumber?: string;
  nonce: number;
}

interface GateTimeInFormProps {
  onSuccess: () => Promise<void>;
  scannedPass?: ScannedPassPrefill | null;
}

export const GateTimeInForm = ({ onSuccess, scannedPass }: GateTimeInFormProps) => {
  const { toast } = useToast();
  const { announce } = useAccessibility();
  const [passCategory, setPassCategory] = useState<PassCategory>("guest");
  const [vehicleTypeId, setVehicleTypeId] = useState("car_suv");
  const [autoAssign, setAutoAssign] = useState(true);
  const [plateNumber, setPlateNumber] = useState("");
  const [stickerNumber, setStickerNumber] = useState("");
  const [vipName, setVipName] = useState("");
  const [driverName, setDriverName] = useState("");
  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [overrideWatchlist, setOverrideWatchlist] = useState(false);
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [lastCheckIn, setLastCheckIn] = useState<ParkingSession | null>(null);
  const [ticketOpen, setTicketOpen] = useState<ParkingSession | null>(null);

  const { data: slotsData } = useQuery({ queryKey: ["slots"], queryFn: () => slotsApi.list() });
  const { data: zonesData } = useQuery({ queryKey: ["zones"], queryFn: () => zonesApi.list() });
  const { data: typesData } = useQuery({ queryKey: ["types"], queryFn: () => typesApi.list() });
  const { data: vehiclesData } = useQuery({ queryKey: ["vehicles"], queryFn: () => vehiclesApi.list() });

  const applyRegisteredVehicle = (v: Vehicle) => {
    setPlateNumber(v.plateNumber);
    setVehicleTypeId(v.vehicleTypeId);
    setPassCategory(v.passCategory);
    setStickerNumber(v.stickerNumber ?? "");
    setDriverName(v.ownerName ?? "");
    if (v.passCategory === "vip") {
      setVipName(v.ownerName ?? "");
    }
    setSelectedSlotId("");
  };

  useEffect(() => {
    if (!scannedPass) return;
    const allVehicles = vehiclesData?.vehicles ?? [];
    const matched = allVehicles.find(
      (v) =>
        (scannedPass.plateNumber &&
          v.plateNumber.toUpperCase() === scannedPass.plateNumber.toUpperCase()) ||
        (scannedPass.stickerNumber &&
          v.stickerNumber?.toUpperCase() === scannedPass.stickerNumber.toUpperCase())
    );
    if (matched) {
      applyRegisteredVehicle(matched);
      return;
    }
    if (scannedPass.plateNumber) setPlateNumber(scannedPass.plateNumber);
    if (scannedPass.passCategory) setPassCategory(scannedPass.passCategory);
    if (scannedPass.stickerNumber) setStickerNumber(scannedPass.stickerNumber);
  }, [scannedPass, vehiclesData]);

  const matchingSuggestions = useMemo(() => {
    const q = plateNumber.trim().toUpperCase();
    if (q.length < 2) return [];
    const all = vehiclesData?.vehicles ?? [];
    return all
      .filter(
        (v) =>
          v.plateNumber.toUpperCase().includes(q) ||
          (v.stickerNumber && v.stickerNumber.toUpperCase().includes(q))
      )
      .filter((v) => v.plateNumber.toUpperCase() !== q)
      .slice(0, 4);
  }, [plateNumber, vehiclesData]);

  const compatibleAvailableSlots = useMemo(() => {
    const all = slotsData?.slots ?? [];
    const preferredZones = getCompatibleZones(vehicleTypeId, passCategory, zonesData?.zones);
    const available = all.filter((slot) => slot.status === "available");
    const preferred = available.filter((slot) => preferredZones.includes(slot.zone));
    return preferred.length > 0 ? preferred : available;
  }, [slotsData, zonesData, vehicleTypeId, passCategory]);

  const handleTimeIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenSlotId = Number(selectedSlotId || compatibleAvailableSlots[0]?.id || 0);
    if (!autoAssign && !chosenSlotId) {
      toast({
        title: "No available bay",
        description: "All parking bays are currently occupied or unavailable.",
        variant: "destructive",
      });
      return;
    }

    const payload = {
      autoAssign,
      slotId: autoAssign ? undefined : chosenSlotId,
      plateNumber: plateNumber.trim(),
      vehicleTypeId,
      passCategory,
      stickerNumber: passCategory === "sticker" ? stickerNumber.trim() : undefined,
      vipName: passCategory === "vip" ? vipName.trim() : undefined,
      driverName: driverName.trim(),
      overrideWatchlist,
    };

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      enqueueGateTimeIn(payload);
      window.dispatchEvent(new Event("parkwise-queue-updated"));
      setPlateNumber("");
      toast({
        title: "Queued offline",
        description: `Check-in for ${payload.plateNumber} saved locally and will auto-sync when online.`,
      });
      return;
    }

    setIsCheckingIn(true);
    try {
      const res = await sessionsApi.timeIn(payload);
      setLastCheckIn(res.session);
      setPlateNumber("");
      setStickerNumber("");
      setVipName("");
      setDriverName("");
      setSelectedSlotId("");
      setOverrideWatchlist(false);
      await onSuccess();
      const msg = `Reference ${res.session.referenceNumber} assigned to bay ${res.session.slotCode}.`;
      playCheckIn();
      announce(msg);
      toast({ title: "Time-In recorded", description: msg });
    } catch (error) {
      playAlert();
      toast({
        title: "Time-In failed",
        description: error instanceof ApiError ? error.message : "Could not record entry.",
        variant: "destructive",
      });
    } finally {
      setIsCheckingIn(false);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleTimeIn} className="space-y-4">
        <div className="space-y-1.5">
          <Label>Entry Pass Category</Label>
          <div className="grid grid-cols-3 gap-2">
            {(["guest", "sticker", "vip"] as PassCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={passCategory === cat}
                onClick={() => {
                  setPassCategory(cat);
                  setSelectedSlotId("");
                }}
                className={`min-h-12 px-2.5 py-2 rounded-lg border text-left transition-colors ${
                  passCategory === cat
                    ? "border-primary bg-primary/5 text-foreground ring-1 ring-primary"
                    : "border-border bg-card hover:bg-muted/40"
                }`}
              >
                <div className="font-semibold text-xs sm:text-sm leading-tight">
                  {cat === "guest" ? "Guest" : cat === "sticker" ? "BCP Sticker" : "VIP Pass"}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
                  {cat === "guest" && "Auto Ref #"}
                  {cat === "sticker" && "Discounted"}
                  {cat === "vip" && "Exempt bay"}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5 relative">
            <Label htmlFor="gate-plate">LTO Plate / E-Bike Tag (Auto-Fill Enabled)</Label>
            <Input
              id="gate-plate"
              required
              className="font-data uppercase h-11"
              placeholder="e.g. NGA-4821 or D2K-841"
              value={plateNumber}
              onChange={(e) => setPlateNumber(e.target.value)}
            />
            <WatchlistAlertStrip
              plateNumber={plateNumber}
              overrideWatchlist={overrideWatchlist}
              onOverrideChange={setOverrideWatchlist}
            />
            {matchingSuggestions.length > 0 && (
              <div
                role="listbox"
                aria-label="Registered campus vehicle suggestions"
                className="rounded-lg border border-border bg-card divide-y divide-border mt-1 shadow-sm"
              >
                {matchingSuggestions.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => applyRegisteredVehicle(v)}
                    className="w-full px-3 py-2 text-left text-xs hover:bg-muted/60 flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-data font-bold text-foreground">{v.plateNumber}</span>{" "}
                      <span className="text-muted-foreground">
                        • {v.ownerName} ({v.vehicleTypeName})
                      </span>
                    </div>
                    <Badge variant="outline" className="text-[10px] shrink-0">
                      {getPassCategoryLabel(v.passCategory)}
                    </Badge>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="gate-vehicle-type">Allowed Vehicle Category</Label>
            <Select
              value={vehicleTypeId}
              onValueChange={(val) => {
                setVehicleTypeId(val);
                setSelectedSlotId("");
              }}
            >
              <SelectTrigger id="gate-vehicle-type" className="h-11">
                <SelectValue placeholder="Choose vehicle category" />
              </SelectTrigger>
              <SelectContent>
                {(typesData?.vehicleTypes ?? []).map((vt) => (
                  <SelectItem key={vt.id} value={vt.id}>
                    {vt.name} — {formatPeso(vt.baseRate)} ({vt.graceMinutes}m grace)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
              <div>
                <Label htmlFor="gate-auto-assign" className="text-xs sm:text-sm font-medium">
                  Auto-Assign Nearest Bay
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Locks next open compatible bay ({compatibleAvailableSlots.length} open)
                </p>
              </div>
            </div>
            <Switch id="gate-auto-assign" checked={autoAssign} onCheckedChange={setAutoAssign} />
          </div>

          {!autoAssign && (
            <div className="space-y-1.5">
              <Label htmlFor="gate-slot">Manual Bay Selection</Label>
              <Select
                value={selectedSlotId || String(compatibleAvailableSlots[0]?.id ?? "")}
                onValueChange={setSelectedSlotId}
              >
                <SelectTrigger id="gate-slot" className="h-11">
                  <SelectValue placeholder="Choose available bay" />
                </SelectTrigger>
                <SelectContent>
                  {compatibleAvailableSlots.map((slot) => (
                    <SelectItem key={slot.id} value={String(slot.id)}>
                      {slot.slotCode} — {getZoneLabel(slot.zone, slot.zoneName)} ({slot.parkingTypeName})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {passCategory === "sticker" && (
            <div className="space-y-1.5">
              <Label htmlFor="gate-sticker">BCP Sticker Number</Label>
              <Input
                id="gate-sticker"
                required
                className="font-data uppercase h-11"
                placeholder="e.g. BCP-MV-2026-0104"
                value={stickerNumber}
                onChange={(e) => setStickerNumber(e.target.value)}
              />
            </div>
          )}

          {passCategory === "vip" && (
            <div className="space-y-1.5">
              <Label htmlFor="gate-vip">VIP Name / Official Title</Label>
              <Input
                id="gate-vip"
                required
                className="h-11"
                placeholder="e.g. Dr. Maria Lourdes Reyes (VPAA)"
                value={vipName}
                onChange={(e) => setVipName(e.target.value)}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="gate-driver">Driver Name (Optional)</Label>
            <Input
              id="gate-driver"
              className="h-11"
              placeholder="Student, faculty, or visitor name"
              value={driverName}
              onChange={(e) => setDriverName(e.target.value)}
            />
          </div>
        </div>

        <Button
          type="submit"
          className="w-full h-11"
          disabled={isCheckingIn || (!autoAssign && compatibleAvailableSlots.length === 0)}
        >
          {isCheckingIn && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />}
          {isCheckingIn ? "Recording Time-In..." : "Confirm Gate Time-In"}
        </Button>
      </form>

      {lastCheckIn && (
        <div
          role="status"
          className="rounded-lg border border-emerald-300 bg-emerald-50 p-3.5 flex flex-col gap-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
              <div className="text-xs">
                <p className="font-semibold text-emerald-950">
                  Ticket <span className="font-data">{lastCheckIn.referenceNumber}</span>
                </p>
                <p className="text-emerald-900">
                  <span className="font-data font-semibold">{lastCheckIn.plateNumber}</span> • Bay{" "}
                  <span className="font-data font-semibold">{lastCheckIn.slotCode}</span>
                </p>
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 bg-white"
              onClick={() => setTicketOpen(lastCheckIn)}
            >
              <Printer className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
              QR Stub
            </Button>
          </div>
        </div>
      )}

      <TicketModal session={ticketOpen} onClose={() => setTicketOpen(null)} />
    </div>
  );
};
