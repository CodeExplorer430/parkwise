import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAccessibility } from "@/lib/accessibility";
import { ApiError, sessionsApi, slotsApi, typesApi } from "@/lib/api";
import { enqueueGateTimeIn } from "@/lib/offlineQueue";
import {
  formatPeso,
  getCompatibleZones,
  getPassCategoryLabel,
  getZoneLabel,
} from "@/lib/formatters";
import type { ParkingSession, PassCategory } from "@/types/parking";
import { CheckCircle2, Sparkles } from "lucide-react";

interface GateTimeInFormProps {
  onSuccess: () => Promise<void>;
}

export const GateTimeInForm = ({ onSuccess }: GateTimeInFormProps) => {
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
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [lastCheckIn, setLastCheckIn] = useState<ParkingSession | null>(null);

  const { data: slotsData } = useQuery({
    queryKey: ["slots"],
    queryFn: () => slotsApi.list(),
  });

  const { data: typesData } = useQuery({
    queryKey: ["types"],
    queryFn: () => typesApi.list(),
  });

  const compatibleAvailableSlots = useMemo(() => {
    const all = slotsData?.slots ?? [];
    const preferredZones = getCompatibleZones(vehicleTypeId, passCategory);
    const available = all.filter((slot) => slot.status === "available");
    const preferred = available.filter((slot) => preferredZones.includes(slot.zone));
    return preferred.length > 0 ? preferred : available;
  }, [slotsData, vehicleTypeId, passCategory]);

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
      await onSuccess();
      const msg = `Reference ${res.session.referenceNumber} assigned to bay ${res.session.slotCode}.`;
      announce(msg);
      toast({ title: "Time-In recorded", description: msg });
    } catch (error) {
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
    <div className="space-y-6">
      <form onSubmit={handleTimeIn} className="space-y-5">
        <div className="space-y-2">
          <Label>Entry Pass Category</Label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(["guest", "sticker", "vip"] as PassCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={passCategory === cat}
                onClick={() => {
                  setPassCategory(cat);
                  setSelectedSlotId("");
                }}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  passCategory === cat
                    ? "border-primary bg-primary/5 text-foreground ring-1 ring-primary"
                    : "border-border bg-card hover:bg-muted/40"
                }`}
              >
                <div className="font-semibold text-sm">{getPassCategoryLabel(cat)}</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {cat === "guest" && "Issues BCP-YYYYMMDD-XXXX ticket"}
                  {cat === "sticker" && "Applies campus sticker discount"}
                  {cat === "vip" && "Exempt VIP / Official bay"}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="gate-vehicle-type">Allowed Campus Vehicle Category</Label>
            <Select
              value={vehicleTypeId}
              onValueChange={(val) => {
                setVehicleTypeId(val);
                setSelectedSlotId("");
              }}
            >
              <SelectTrigger id="gate-vehicle-type">
                <SelectValue placeholder="Choose vehicle category" />
              </SelectTrigger>
              <SelectContent>
                {(typesData?.vehicleTypes ?? []).map((vt) => (
                  <SelectItem key={vt.id} value={vt.id}>
                    {vt.name} — {formatPeso(vt.baseRate)} base ({vt.graceMinutes}m grace)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="gate-plate">LTO Plate / E-Bike Tag</Label>
            <Input
              id="gate-plate"
              required
              className="font-data uppercase"
              placeholder="e.g. NGA-4821 or D2K-841"
              value={plateNumber}
              onChange={(e) => setPlateNumber(e.target.value)}
            />
          </div>

          <div className="md:col-span-2 flex items-center justify-between rounded-lg border border-border bg-muted/30 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              <div>
                <Label htmlFor="gate-auto-assign" className="text-sm font-medium">
                  Auto-Assign Nearest Compatible Bay
                </Label>
                <p className="text-xs text-muted-foreground">
                  Server locks and allocates the next free bay in the matching campus zone
                </p>
              </div>
            </div>
            <Switch id="gate-auto-assign" checked={autoAssign} onCheckedChange={setAutoAssign} />
          </div>

          {!autoAssign && (
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="gate-slot">Manual Bay Selection</Label>
              <Select
                value={selectedSlotId || String(compatibleAvailableSlots[0]?.id ?? "")}
                onValueChange={setSelectedSlotId}
              >
                <SelectTrigger id="gate-slot">
                  <SelectValue placeholder="Choose available bay" />
                </SelectTrigger>
                <SelectContent>
                  {compatibleAvailableSlots.map((slot) => (
                    <SelectItem key={slot.id} value={String(slot.id)}>
                      {slot.slotCode} — {getZoneLabel(slot.zone)} ({slot.parkingTypeName})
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
                className="font-data uppercase"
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
              placeholder="Student, faculty, or visitor name"
              value={driverName}
              onChange={(e) => setDriverName(e.target.value)}
            />
          </div>
        </div>

        <Button
          type="submit"
          disabled={isCheckingIn || (!autoAssign && compatibleAvailableSlots.length === 0)}
        >
          {isCheckingIn ? "Recording Time-In..." : "Confirm Gate Time-In"}
        </Button>
      </form>

      {lastCheckIn && (
        <div
          role="status"
          className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-emerald-950">
                Entry Ticket Issued:{" "}
                <span className="font-data">{lastCheckIn.referenceNumber}</span>
              </p>
              <p className="text-sm text-emerald-900">
                Plate <span className="font-data font-semibold">{lastCheckIn.plateNumber}</span> •
                Bay <span className="font-data font-semibold">{lastCheckIn.slotCode}</span> •{" "}
                {getPassCategoryLabel(lastCheckIn.passCategory)}
              </p>
            </div>
          </div>
          <Badge className="bg-emerald-800 text-white self-start sm:self-center">PARKED</Badge>
        </div>
      )}
    </div>
  );
};
