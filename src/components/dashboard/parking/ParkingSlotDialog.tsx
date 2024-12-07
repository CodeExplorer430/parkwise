import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ParkingSlot, Vehicle } from "./types";

type ParkingSlotDialogProps = {
  slot: ParkingSlot;
  isAdmin: boolean;
  vehicles?: Vehicle[];
  selectedVehicle: string;
  onVehicleSelect: (value: string) => void;
  onAssignSlot: () => void;
  onEndParking: () => void;
  calculateDuration: (entryTime?: Date) => number;
  calculateFee: (duration: number, type: string) => number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const ParkingSlotDialog = ({
  slot,
  isAdmin,
  vehicles,
  selectedVehicle,
  onVehicleSelect,
  onAssignSlot,
  onEndParking,
  calculateDuration,
  calculateFee,
  open,
  onOpenChange,
}: ParkingSlotDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Manage Parking Slot {slot.id}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <p className="text-sm font-medium">Current Status: {slot.status}</p>
            {slot.entryTime && (
              <>
                <p className="text-sm">
                  Entry Time: {new Date(slot.entryTime).toLocaleString()}
                </p>
                <p className="text-sm">
                  Duration: {calculateDuration(slot.entryTime)} minutes
                </p>
                <p className="text-sm font-semibold">
                  Current Fee: ₱{calculateFee(calculateDuration(slot.entryTime), slot.type)}
                </p>
              </>
            )}
          </div>
          {slot.status === "available" && vehicles && vehicles.length > 0 && (
            <div className="space-y-4">
              <Select
                value={selectedVehicle}
                onValueChange={onVehicleSelect}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select vehicle" />
                </SelectTrigger>
                <SelectContent>
                  {vehicles.map((vehicle) => (
                    <SelectItem key={vehicle.id} value={vehicle.id.toString()}>
                      {vehicle.plate_number} ({vehicle.type})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={onAssignSlot}
                disabled={!selectedVehicle}
                className="w-full"
              >
                Book Parking Slot
              </Button>
            </div>
          )}
          {slot.status === "occupied" && isAdmin && (
            <Button
              variant="destructive"
              onClick={onEndParking}
              className="w-full"
            >
              End Parking
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};