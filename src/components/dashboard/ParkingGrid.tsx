import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { ApiError, reservationsApi, sessionsApi, slotsApi, typesApi, vehiclesApi } from "@/lib/api";
import { formatDuration, getZoneLabel } from "@/lib/formatters";
import { playAlert, playCheckIn, playCheckout } from "@/lib/sound";
import type { ParkingSession, ParkingSlot, PaymentMethod, SlotStatus, SlotZone } from "@/types/parking";
import { AlertTriangle, CheckCircle2, Clock, Lock, Wrench } from "lucide-react";
import { AddBayDialog } from "./AddBayDialog";
import { ReceiptModal } from "./ReceiptModal";
import { SlotDetailDialog } from "./SlotDetailDialog";

const ZONE_FILTERS: Array<{ value: "all" | SlotZone; label: string }> = [
  { value: "all", label: "All Zones" },
  { value: "bicycle_ebike", label: "Bicycle / E-Bike" },
  { value: "motorcycle", label: "Motorcycle" },
  { value: "tricycle_etrike", label: "Tricycle" },
  { value: "car_suv", label: "Car / SUV" },
  { value: "van_service", label: "Service Van" },
  { value: "vip", label: "VIP" },
  { value: "pwd", label: "PWD" },
];

const CREATE_ZONE_OPTIONS = ZONE_FILTERS.filter(
  (item): item is { value: SlotZone; label: string } => item.value !== "all"
);

function statusIcon(status: SlotStatus, isOverstay = false) {
  if (isOverstay) return <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />;
  switch (status) {
    case "available":
      return <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />;
    case "occupied":
      return <Clock className="h-3.5 w-3.5" aria-hidden="true" />;
    case "reserved":
      return <Lock className="h-3.5 w-3.5" aria-hidden="true" />;
    case "maintenance":
    default:
      return <Wrench className="h-3.5 w-3.5" aria-hidden="true" />;
  }
}

export const ParkingGrid = ({ isStaff = false }: { isStaff?: boolean }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [zoneFilter, setZoneFilter] = useState<"all" | SlotZone>("all");
  const [busySlotId, setBusySlotId] = useState<number | null>(null);
  const [reservePlate, setReservePlate] = useState("");
  const [quickPayMethod, setQuickPayMethod] = useState<PaymentMethod>("cash");
  const [receiptSession, setReceiptSession] = useState<ParkingSession | null>(null);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["slots", zoneFilter],
    queryFn: () => slotsApi.list(zoneFilter === "all" ? undefined : zoneFilter),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });

  const { data: typesData } = useQuery({
    queryKey: ["types"],
    queryFn: () => typesApi.list(),
    enabled: isAdmin,
  });

  const { data: myVehiclesData } = useQuery({
    queryKey: ["vehicles"],
    queryFn: () => vehiclesApi.list(),
    enabled: !isStaff,
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["slots"] }),
      queryClient.invalidateQueries({ queryKey: ["sessions"] }),
      queryClient.invalidateQueries({ queryKey: ["analytics"] }),
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    ]);
  };

  const handleStatusChange = async (slot: ParkingSlot, nextStatus: Exclude<SlotStatus, "occupied">) => {
    setBusySlotId(slot.id);
    try {
      await slotsApi.updateStatus(slot.id, nextStatus);
      await invalidateAll();
      toast({ title: "Bay updated", description: `Bay ${slot.slotCode} marked as ${nextStatus}.` });
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof ApiError ? error.message : "Could not update bay status.",
        variant: "destructive",
      });
    } finally {
      setBusySlotId(null);
    }
  };

  const handleQuickTimeOut = async (slot: ParkingSlot) => {
    setBusySlotId(slot.id);
    try {
      const res = await sessionsApi.timeOut({ slotId: slot.id, paymentMethod: quickPayMethod });
      await invalidateAll();
      setReceiptSession(res.session);
      playCheckout();
      toast({
        title: "Bay released",
        description: `${res.session.plateNumber} timed out (${res.session.paymentMethod.toUpperCase()}). Receipt ${res.session.receiptNumber}.`,
      });
    } catch (error) {
      playAlert();
      toast({
        title: "Time-Out failed",
        description: error instanceof ApiError ? error.message : "Could not release bay.",
        variant: "destructive",
      });
    } finally {
      setBusySlotId(null);
    }
  };

  const handleReserveBay = async (slot: ParkingSlot) => {
    const clean = reservePlate.trim().toUpperCase();
    if (clean.length < 3) {
      playAlert();
      toast({ title: "Plate required", description: "Enter your LTO plate or e-bike tag.", variant: "destructive" });
      return;
    }
    setBusySlotId(slot.id);
    try {
      const res = await reservationsApi.create({ slotId: slot.id, plateNumber: clean, holdMinutes: 30 });
      await invalidateAll();
      setReservePlate("");
      playCheckIn();
      toast({
        title: `Bay ${slot.slotCode} reserved (30m)`,
        description: `Code ${res.reservation.reservationCode} — show plate ${clean} at Main Gate.`,
      });
    } catch (error) {
      playAlert();
      toast({
        title: "Reservation failed",
        description: error instanceof ApiError ? error.message : "Could not reserve bay.",
        variant: "destructive",
      });
    } finally {
      setBusySlotId(null);
    }
  };

  const handleCancelReservation = async (slot: ParkingSlot) => {
    if (!slot.activeReservation) return;
    setBusySlotId(slot.id);
    try {
      await reservationsApi.cancel(slot.activeReservation.id);
      await invalidateAll();
      toast({ title: "Reservation cancelled", description: `Bay ${slot.slotCode} is open again.` });
    } catch (error) {
      playAlert();
      toast({
        title: "Cancel failed",
        description: error instanceof ApiError ? error.message : "Could not cancel reservation.",
        variant: "destructive",
      });
    } finally {
      setBusySlotId(null);
    }
  };

  const slots = data?.slots ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter bays by campus zone">
          {ZONE_FILTERS.map((item) => (
            <Button
              key={item.value}
              size="sm"
              variant={zoneFilter === item.value ? "default" : "outline"}
              onClick={() => setZoneFilter(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <AddBayDialog
              zoneOptions={CREATE_ZONE_OPTIONS}
              parkingTypes={typesData?.parkingTypes ?? []}
              onCreated={invalidateAll}
            />
          )}
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            Refresh
          </Button>
        </div>
      </div>

      {isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {Array.from({ length: 12 }).map((_, idx) => (
            <Skeleton key={idx} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      )}

      {isError && (
        <div role="alert" className="p-4 border border-destructive/40 bg-destructive/10 rounded-lg text-sm text-destructive">
          Could not load parking bays from the PHP API. Verify the backend server is running.
        </div>
      )}

      {!isLoading && !isError && slots.length === 0 && (
        <div className="p-8 text-center text-sm text-muted-foreground border border-dashed rounded-lg bg-card">
          No parking bays configured in this zone.
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {slots.map((slot) => {
          const isOverstay = Boolean(slot.activeSession?.isOverstay);
          return (
            <Dialog key={slot.id}>
              <DialogTrigger asChild>
                <button
                  type="button"
                  aria-label={`Bay ${slot.slotCode}, ${getZoneLabel(slot.zone)}, status ${slot.status}${
                    slot.activeSession ? `, plate ${slot.activeSession.plateNumber}` : ""
                  }`}
                  className={cn(
                    "w-full text-center rounded-xl border p-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    slot.status === "available" && "bg-emerald-50/70 border-emerald-300 hover:bg-emerald-50",
                    slot.status === "occupied" && !isOverstay && "bg-red-50/80 border-red-300 hover:bg-red-50",
                    isOverstay && "bg-amber-50 border-amber-500 hover:bg-amber-100/70",
                    slot.status === "reserved" && "bg-amber-50/70 border-amber-300 hover:bg-amber-50",
                    slot.status === "maintenance" && "bg-muted border-border hover:bg-muted/80"
                  )}
                >
                  <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground truncate">
                    {getZoneLabel(slot.zone)}
                  </div>
                  <div className="text-lg font-data font-bold text-foreground mt-0.5">
                    {slot.slotCode}
                  </div>
                  <div
                    className={cn(
                      "mt-1.5 inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full",
                      slot.status === "available" && "bg-emerald-100 text-emerald-900",
                      slot.status === "occupied" && !isOverstay && "bg-red-100 text-red-900",
                      isOverstay && "bg-amber-200 text-amber-950",
                      slot.status === "reserved" && "bg-amber-100 text-amber-900",
                      slot.status === "maintenance" && "bg-secondary text-secondary-foreground"
                    )}
                  >
                    {statusIcon(slot.status, isOverstay)}
                    <span className="capitalize">{isOverstay ? "Overstay" : slot.status}</span>
                  </div>
                  {slot.activeSession && (
                    <div className="pt-1.5 space-y-0.5">
                      <div className="text-xs font-data font-semibold text-foreground truncate">
                        {slot.activeSession.plateNumber}
                      </div>
                      <div className="text-[11px] font-data text-muted-foreground">
                        {formatDuration(slot.activeSession.durationMinutes)}
                      </div>
                    </div>
                  )}
                  {!slot.activeSession && slot.activeReservation && (
                    <div className="pt-1.5 space-y-0.5">
                      <div className="text-xs font-data font-semibold text-amber-950 truncate">
                        {slot.activeReservation.plateNumber}
                      </div>
                      <div className="text-[11px] font-data text-amber-900">
                        {slot.activeReservation.remainingMinutes}m hold
                      </div>
                    </div>
                  )}
                </button>
              </DialogTrigger>
              <SlotDetailDialog
                slot={slot}
                isStaff={isStaff}
                currentUserId={user?.id}
                busy={busySlotId === slot.id}
                reservePlate={reservePlate}
                myVehicles={myVehiclesData?.vehicles ?? []}
                quickPayMethod={quickPayMethod}
                onQuickPayMethodChange={setQuickPayMethod}
                onReservePlateChange={setReservePlate}
                onReserve={() => void handleReserveBay(slot)}
                onCancelReservation={() => void handleCancelReservation(slot)}
                onQuickTimeOut={() => void handleQuickTimeOut(slot)}
                onStatusChange={(next) => void handleStatusChange(slot, next)}
              />
            </Dialog>
          );
        })}
      </div>

      <ReceiptModal session={receiptSession} onClose={() => setReceiptSession(null)} />
    </div>
  );
};
