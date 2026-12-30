import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ApiError, sessionsApi, slotsApi, typesApi } from "@/lib/api";
import {
  formatPeso,
  getCompatibleZones,
  getPassCategoryLabel,
  getWheelImage,
  getZoneLabel,
} from "@/lib/formatters";
import type { ParkingSession, PassCategory } from "@/types/parking";
import { CheckCircle2 } from "lucide-react";

interface GateTimeInFormProps {
  onSuccess: () => Promise<void>;
}

export const GateTimeInForm = ({ onSuccess }: GateTimeInFormProps) => {
  const { toast } = useToast();
  const [passCategory, setPassCategory] = useState<PassCategory>("guest");
  const [vehicleTypeId, setVehicleTypeId] = useState("4wheels");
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
    if (!chosenSlotId) {
      toast({
        title: "No available bay",
        description: "All parking bays are currently occupied or unavailable.",
        variant: "destructive",
      });
      return;
    }

    setIsCheckingIn(true);
    try {
      const res = await sessionsApi.timeIn({
        slotId: chosenSlotId,
        plateNumber: plateNumber.trim(),
        vehicleTypeId,
        passCategory,
        stickerNumber: passCategory === "sticker" ? stickerNumber.trim() : undefined,
        vipName: passCategory === "vip" ? vipName.trim() : undefined,
        driverName: driverName.trim(),
      });
      setLastCheckIn(res.session);
      setPlateNumber("");
      setStickerNumber("");
      setVipName("");
      setDriverName("");
      setSelectedSlotId("");
      await onSuccess();
      toast({
        title: "Time-In recorded",
        description: `Reference ${res.session.referenceNumber} assigned to bay ${res.session.slotCode}.`,
      });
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
          <Label>1. Select Entry Pass Category</Label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(["guest", "sticker", "vip"] as PassCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setPassCategory(cat);
                  setSelectedSlotId("");
                }}
                className={`p-3 rounded-lg border text-left transition-colors ${
                  passCategory === cat
                    ? "border-blue-700 bg-blue-50 text-blue-950"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="font-semibold text-sm">{getPassCategoryLabel(cat)}</div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {cat === "guest" && "Auto-issues BCP Reference Number"}
                  {cat === "sticker" && "Applies registered BCP sticker discount"}
                  {cat === "vip" && "Exempt from campus parking fees"}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label>2. Select Vehicle Wheel Class</Label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(typesData?.vehicleTypes ?? []).map((vt) => (
              <button
                key={vt.id}
                type="button"
                onClick={() => {
                  setVehicleTypeId(vt.id);
                  setSelectedSlotId("");
                }}
                className={`rounded-lg border overflow-hidden text-left transition-colors ${
                  vehicleTypeId === vt.id
                    ? "border-blue-700 ring-2 ring-blue-200 bg-blue-50"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <img src={getWheelImage(vt.id)} alt={vt.name} className="h-20 w-full object-cover" />
                <div className="p-2">
                  <div className="text-xs font-semibold text-slate-900 truncate">{vt.name}</div>
                  <div className="text-xs text-slate-600">{formatPeso(vt.baseRate)} base</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="gate-plate">Plate Number</Label>
            <Input
              id="gate-plate"
              required
              placeholder="e.g. NGA-4821"
              value={plateNumber}
              onChange={(e) => setPlateNumber(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gate-slot">Assign Available Bay</Label>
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

          {passCategory === "sticker" && (
            <div className="space-y-1.5">
              <Label htmlFor="gate-sticker">BCP Sticker Number</Label>
              <Input
                id="gate-sticker"
                required
                placeholder="e.g. BCP-STK-2024-014"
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
                placeholder="e.g. Campus Director"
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
          disabled={isCheckingIn || compatibleAvailableSlots.length === 0}
          className="bg-blue-800 hover:bg-blue-900"
        >
          {isCheckingIn ? "Recording Time-In..." : "Confirm Gate Time-In"}
        </Button>
      </form>

      {lastCheckIn && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-emerald-700 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold text-emerald-950">
                Entry Ticket Issued: {lastCheckIn.referenceNumber}
              </p>
              <p className="text-sm text-emerald-800">
                Plate {lastCheckIn.plateNumber} • Bay {lastCheckIn.slotCode} •{" "}
                {getPassCategoryLabel(lastCheckIn.passCategory)}
              </p>
            </div>
          </div>
          <Badge className="bg-emerald-700 text-white self-start sm:self-center">PARKED</Badge>
        </div>
      )}
    </div>
  );
};
