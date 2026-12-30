import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDuration, formatPeso, getPassCategoryLabel, getZoneLabel } from "@/lib/formatters";
import type { ParkingSlot, PaymentMethod, SlotStatus, Vehicle } from "@/types/parking";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarClock, Loader2 } from "lucide-react";

interface SlotDetailDialogProps {
  slot: ParkingSlot;
  isStaff: boolean;
  currentUserId?: number;
  busy: boolean;
  reservePlate: string;
  myVehicles?: Vehicle[];
  quickPayMethod: PaymentMethod;
  onQuickPayMethodChange: (value: PaymentMethod) => void;
  onReservePlateChange: (value: string) => void;
  onReserve: () => void;
  onCancelReservation: () => void;
  onQuickTimeOut: () => void;
  onStatusChange: (next: Exclude<SlotStatus, "occupied">) => void;
}

export const SlotDetailDialog = ({
  slot,
  isStaff,
  currentUserId,
  busy,
  reservePlate,
  myVehicles = [],
  quickPayMethod,
  onQuickPayMethodChange,
  onReservePlateChange,
  onReserve,
  onCancelReservation,
  onQuickTimeOut,
  onStatusChange,
}: SlotDetailDialogProps) => (
  <DialogContent>
    <DialogHeader>
      <DialogTitle>
        Bay <span className="font-data">{slot.slotCode}</span> — {slot.parkingTypeName}
      </DialogTitle>
      <DialogDescription>
        Zone: {getZoneLabel(slot.zone)} • Rate Multiplier: {slot.multiplier}x
      </DialogDescription>
    </DialogHeader>
    <div className="space-y-4 py-2 text-sm">
      <div className="flex items-center justify-between">
        <span className="text-muted-foreground">Current Status</span>
        <Badge variant="outline" className="capitalize">
          {slot.status}
        </Badge>
      </div>

      {slot.activeSession ? (
        <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-1.5">
          <div>
            <strong>Reference #:</strong>{" "}
            <span className="font-data">{slot.activeSession.referenceNumber}</span>
          </div>
          <div>
            <strong>Plate:</strong>{" "}
            <span className="font-data">{slot.activeSession.plateNumber}</span> (
            {slot.activeSession.vehicleTypeName})
          </div>
          <div>
            <strong>Pass:</strong> {getPassCategoryLabel(slot.activeSession.passCategory)}
          </div>
          <div>
            <strong>Entry Time (PHT):</strong>{" "}
            <span className="font-data text-xs">{slot.activeSession.entryTime}</span>
          </div>
          <div>
            <strong>Elapsed:</strong>{" "}
            <span className="font-data">{formatDuration(slot.activeSession.durationMinutes)}</span>
            {slot.activeSession.isOverstay && (
              <Badge variant="destructive" className="ml-2">
                Overstay Alert
              </Badge>
            )}
          </div>
          <div className="text-base font-bold text-foreground pt-1">
            Estimated Fee:{" "}
            <span className="font-data">{formatPeso(slot.activeSession.estimatedFee)}</span>
          </div>
        </div>
      ) : slot.activeReservation ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50/70 p-3.5 space-y-1.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-amber-950">
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
            30-Min Hold: <span className="font-data">{slot.activeReservation.reservationCode}</span>
          </div>
          <div>
            <strong>Plate:</strong>{" "}
            <span className="font-data">{slot.activeReservation.plateNumber}</span> (
            {slot.activeReservation.userName})
          </div>
          <div>
            <strong>Expires (PHT):</strong>{" "}
            <span className="font-data">{slot.activeReservation.expiresAt}</span> (
            {slot.activeReservation.remainingMinutes} mins left)
          </div>
          {(isStaff || slot.activeReservation.userId === currentUserId) && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={onCancelReservation}
              className="mt-2 bg-white"
            >
              Cancel Reservation &amp; Release Bay
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-muted-foreground">
            {slot.status === "available"
              ? "This bay is open. Reserve it for 30 minutes before arriving at Main Gate."
              : slot.status === "occupied"
                ? "This bay is currently occupied by another campus vehicle (details hidden under RA 10173 privacy)."
                : slot.status === "reserved"
                  ? "This bay is currently held under an active reservation."
                  : `This bay is currently marked as ${slot.status}.`}
          </p>
          {slot.status === "available" && (slot.zone !== "vip" || isStaff) && (
            <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
              <Label htmlFor={`res-plate-${slot.id}`} className="text-xs font-semibold">
                Pre-Reserve Bay {slot.slotCode} (30-min hold)
              </Label>
              {!isStaff && myVehicles.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {myVehicles.map((v) => (
                    <Button
                      key={v.id}
                      type="button"
                      size="sm"
                      variant={reservePlate.toUpperCase() === v.plateNumber.toUpperCase() ? "default" : "outline"}
                      className="h-7 px-2 font-data text-[11px]"
                      onClick={() => onReservePlateChange(v.plateNumber)}
                    >
                      {v.plateNumber}
                    </Button>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <Input
                  id={`res-plate-${slot.id}`}
                  className="font-data uppercase h-9"
                  placeholder="Enter plate (e.g. NGA-4821)"
                  value={reservePlate}
                  onChange={(e) => onReservePlateChange(e.target.value)}
                />
                <Button type="button" size="sm" disabled={busy} onClick={onReserve}>
                  {busy && <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" aria-hidden="true" />}
                  Hold 30m
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {isStaff && slot.status === "occupied" && (
        <div className="space-y-2.5 pt-2 border-t border-border">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={`quick-pay-${slot.id}`} className="text-xs font-medium">
              Settlement Tender
            </Label>
            <Select
              value={quickPayMethod}
              onValueChange={(v) => onQuickPayMethodChange(v as PaymentMethod)}
            >
              <SelectTrigger id={`quick-pay-${slot.id}`} className="h-9 w-36 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="cash">Cash (₱)</SelectItem>
                <SelectItem value="gcash">GCash</SelectItem>
                <SelectItem value="maya">Maya</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button variant="destructive" className="w-full" disabled={busy} onClick={onQuickTimeOut}>
            {busy && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />}
            {busy ? "Processing Time-Out..." : "Process Time-Out & Issue Receipt"}
          </Button>
        </div>
      )}

      {isStaff && slot.status !== "occupied" && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
          {(["available", "reserved", "maintenance"] as const).map((next) => (
            <Button
              key={next}
              size="sm"
              variant={slot.status === next ? "default" : "outline"}
              disabled={busy || slot.status === next}
              onClick={() => onStatusChange(next)}
            >
              Set {next.charAt(0).toUpperCase() + next.slice(1)}
            </Button>
          ))}
        </div>
      )}
    </div>
  </DialogContent>
);
