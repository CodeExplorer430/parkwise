import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { ApiError, sessionsApi, slotsApi } from "@/lib/api";
import { formatDuration, formatPeso, getPassCategoryLabel, getZoneLabel } from "@/lib/formatters";
import type { ParkingSlot, SlotStatus, SlotZone } from "@/types/parking";
import { CheckCircle2, Clock, Lock, Wrench } from "lucide-react";

const ZONE_FILTERS: Array<{ value: "all" | SlotZone; label: string }> = [
  { value: "all", label: "All Zones" },
  { value: "2wheels", label: "2 Wheels" },
  { value: "3_4wheels", label: "3–4 Wheels" },
  { value: "6plus_wheels", label: "6+ Wheels" },
  { value: "vip", label: "VIP Bays" },
  { value: "pwd", label: "PWD Bays" },
];

function statusIcon(status: SlotStatus) {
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
  const [zoneFilter, setZoneFilter] = useState<"all" | SlotZone>("all");
  const [busySlotId, setBusySlotId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["slots", zoneFilter],
    queryFn: () => slotsApi.list(zoneFilter === "all" ? undefined : zoneFilter),
  });

  const invalidateAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["slots"] }),
      queryClient.invalidateQueries({ queryKey: ["sessions"] }),
      queryClient.invalidateQueries({ queryKey: ["analytics"] }),
    ]);
  };

  const handleStatusChange = async (slot: ParkingSlot, nextStatus: Exclude<SlotStatus, "occupied">) => {
    setBusySlotId(slot.id);
    try {
      await slotsApi.updateStatus(slot.id, nextStatus);
      await invalidateAll();
      toast({
        title: "Bay updated",
        description: `Bay ${slot.slotCode} marked as ${nextStatus}.`,
      });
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
      const res = await sessionsApi.timeOut({ slotId: slot.id });
      await invalidateAll();
      toast({
        title: "Bay released",
        description: `${res.session.plateNumber} timed out. Fee: ${formatPeso(res.session.amountDue)}.`,
      });
    } catch (error) {
      toast({
        title: "Time-Out failed",
        description: error instanceof ApiError ? error.message : "Could not release bay.",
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
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter bays by campus zone">
          {ZONE_FILTERS.map((item) => (
            <Button
              key={item.value}
              size="sm"
              variant={zoneFilter === item.value ? "default" : "outline"}
              className={zoneFilter === item.value ? "bg-blue-800 hover:bg-blue-900" : ""}
              onClick={() => setZoneFilter(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <Button size="sm" variant="ghost" onClick={() => void refetch()}>
          Refresh Bays
        </Button>
      </div>

      {isLoading && (
        <div className="p-8 text-center text-sm text-slate-500 border rounded-lg bg-white">
          Loading live BCP campus parking bays...
        </div>
      )}

      {isError && (
        <div role="alert" className="p-4 border border-red-200 bg-red-50 rounded-lg text-sm text-red-700">
          Could not load parking bays from the PHP API. Verify the backend server and MySQL are running.
        </div>
      )}

      {!isLoading && !isError && slots.length === 0 && (
        <div className="p-8 text-center text-sm text-slate-500 border border-dashed rounded-lg bg-white">
          No parking bays configured in this zone.
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {slots.map((slot) => (
          <Dialog key={slot.id}>
            <DialogTrigger asChild>
              <Card
                role="button"
                tabIndex={0}
                className={cn(
                  "p-3.5 cursor-pointer transition-all hover:shadow-md focus-visible:ring-2 focus-visible:ring-blue-700",
                  slot.status === "available" && "bg-emerald-50/70 border-emerald-200",
                  slot.status === "occupied" && "bg-red-50/80 border-red-200",
                  slot.status === "reserved" && "bg-amber-50/80 border-amber-200",
                  slot.status === "maintenance" && "bg-slate-100 border-slate-300"
                )}
              >
                <div className="text-center space-y-1.5">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-slate-600">
                    {getZoneLabel(slot.zone)}
                  </div>
                  <div className="text-lg font-bold text-slate-900">{slot.slotCode}</div>
                  <div
                    className={cn(
                      "inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full",
                      slot.status === "available" && "bg-emerald-100 text-emerald-800",
                      slot.status === "occupied" && "bg-red-100 text-red-800",
                      slot.status === "reserved" && "bg-amber-100 text-amber-900",
                      slot.status === "maintenance" && "bg-slate-200 text-slate-800"
                    )}
                  >
                    {statusIcon(slot.status)}
                    <span className="capitalize">{slot.status}</span>
                  </div>
                  {slot.activeSession && (
                    <div className="pt-1 space-y-0.5">
                      <div className="text-xs font-semibold text-slate-800 truncate">
                        {slot.activeSession.plateNumber}
                      </div>
                      <Badge variant="secondary" className="text-[11px]">
                        {formatDuration(slot.activeSession.durationMinutes)}
                      </Badge>
                    </div>
                  )}
                </div>
              </Card>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  Bay {slot.slotCode} — {slot.parkingTypeName}
                </DialogTitle>
                <DialogDescription>
                  Zone: {getZoneLabel(slot.zone)} • Rate Multiplier: {slot.multiplier}x
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Current Status</span>
                  <Badge variant="outline" className="capitalize">
                    {slot.status}
                  </Badge>
                </div>

                {slot.activeSession ? (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                    <div>
                      <strong>Reference #:</strong> {slot.activeSession.referenceNumber}
                    </div>
                    <div>
                      <strong>Plate:</strong> {slot.activeSession.plateNumber} (
                      {slot.activeSession.vehicleTypeName})
                    </div>
                    <div>
                      <strong>Pass:</strong> {getPassCategoryLabel(slot.activeSession.passCategory)}
                    </div>
                    <div>
                      <strong>Entry Time:</strong> {slot.activeSession.entryTime}
                    </div>
                    <div>
                      <strong>Elapsed:</strong> {formatDuration(slot.activeSession.durationMinutes)}
                    </div>
                    <div className="text-base font-bold text-slate-900 pt-1">
                      Estimated Fee: {formatPeso(slot.activeSession.estimatedFee)}
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-600">
                    {slot.status === "available"
                      ? "This bay is open for campus vehicles. Use Gate Operations to check in a vehicle."
                      : `This bay is currently marked as ${slot.status}.`}
                  </p>
                )}

                {isStaff && slot.status === "occupied" && (
                  <Button
                    variant="destructive"
                    className="w-full"
                    disabled={busySlotId === slot.id}
                    onClick={() => handleQuickTimeOut(slot)}
                  >
                    {busySlotId === slot.id ? "Processing Time-Out..." : "Process Time-Out & Release Bay"}
                  </Button>
                )}

                {isStaff && slot.status !== "occupied" && (
                  <div className="flex flex-wrap gap-2 pt-2 border-t">
                    <Button
                      size="sm"
                      variant={slot.status === "available" ? "default" : "outline"}
                      disabled={busySlotId === slot.id || slot.status === "available"}
                      onClick={() => handleStatusChange(slot, "available")}
                    >
                      Set Available
                    </Button>
                    <Button
                      size="sm"
                      variant={slot.status === "reserved" ? "default" : "outline"}
                      disabled={busySlotId === slot.id || slot.status === "reserved"}
                      onClick={() => handleStatusChange(slot, "reserved")}
                    >
                      Set Reserved
                    </Button>
                    <Button
                      size="sm"
                      variant={slot.status === "maintenance" ? "default" : "outline"}
                      disabled={busySlotId === slot.id || slot.status === "maintenance"}
                      onClick={() => handleStatusChange(slot, "maintenance")}
                    >
                      Maintenance
                    </Button>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        ))}
      </div>
    </div>
  );
};
