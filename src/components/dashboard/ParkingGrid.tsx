import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

type ParkingSlot = {
  id: string;
  status: "available" | "occupied" | "reserved";
  type: "regular" | "vip" | "disabled";
  vehicleId?: string;
  entryTime?: Date;
  duration?: number; // in minutes
};

type Vehicle = {
  id: string;
  plateNumber: string;
  type: string;
};

const mockVehicles: Vehicle[] = [
  { id: "1", plateNumber: "ABC-123", type: "car" },
  { id: "2", plateNumber: "XYZ-789", type: "motorcycle" },
];

const mockSlots: ParkingSlot[] = Array.from({ length: 20 }, (_, i) => ({
  id: `slot-${i + 1}`,
  status: Math.random() > 0.5 ? "available" : "occupied",
  type: i < 5 ? "vip" : i < 15 ? "regular" : "disabled",
  ...(Math.random() > 0.5 && {
    vehicleId: "1",
    entryTime: new Date(Date.now() - Math.random() * 86400000),
  }),
}));

export const ParkingGrid = ({ isAdmin = false }) => {
  const [slots, setSlots] = useState<ParkingSlot[]>(mockSlots);
  const [selectedVehicle, setSelectedVehicle] = useState<string>("");

  const calculateDuration = (entryTime?: Date) => {
    if (!entryTime) return 0;
    const now = new Date();
    const diff = now.getTime() - entryTime.getTime();
    return Math.round(diff / (1000 * 60)); // Convert to minutes
  };

  const calculateFee = (duration: number, type: string) => {
    const baseRate = type === "vip" ? 50 : 30;
    const hourlyRate = type === "vip" ? 100 : 60;
    const hours = Math.ceil(duration / 60);
    return baseRate + (hours * hourlyRate);
  };

  const handleAssignSlot = (slotId: string) => {
    if (!selectedVehicle) return;

    setSlots(
      slots.map((slot) =>
        slot.id === slotId
          ? {
              ...slot,
              status: "occupied",
              vehicleId: selectedVehicle,
              entryTime: new Date(),
            }
          : slot
      )
    );
    setSelectedVehicle("");
  };

  const handleEndParking = (slotId: string) => {
    setSlots(
      slots.map((slot) =>
        slot.id === slotId
          ? {
              ...slot,
              status: "available",
              vehicleId: undefined,
              entryTime: undefined,
            }
          : slot
      )
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 p-4">
        {slots.map((slot) => (
          <Dialog key={slot.id}>
            <DialogTrigger asChild>
              <Card
                className={cn(
                  "p-4 cursor-pointer transition-all duration-200 hover:scale-105",
                  slot.status === "available" && "bg-green-50 border-green-200",
                  slot.status === "occupied" && "bg-red-50 border-red-200",
                  slot.status === "reserved" && "bg-yellow-50 border-yellow-200"
                )}
              >
                <div className="text-center">
                  <div
                    className={cn(
                      "text-sm font-medium mb-1",
                      slot.type === "vip" && "text-purple-600",
                      slot.type === "disabled" && "text-blue-600",
                      slot.type === "regular" && "text-gray-600"
                    )}
                  >
                    {slot.type.toUpperCase()}
                  </div>
                  <div className="text-lg font-bold">{slot.id}</div>
                  <div
                    className={cn(
                      "text-sm",
                      slot.status === "available" && "text-green-600",
                      slot.status === "occupied" && "text-red-600",
                      slot.status === "reserved" && "text-yellow-600"
                    )}
                  >
                    {slot.status.charAt(0).toUpperCase() + slot.status.slice(1)}
                  </div>
                  {slot.entryTime && (
                    <div className="mt-2">
                      <Badge variant="secondary">
                        {calculateDuration(slot.entryTime)} mins
                      </Badge>
                    </div>
                  )}
                </div>
              </Card>
            </DialogTrigger>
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
                        Entry Time: {slot.entryTime.toLocaleString()}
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
                {slot.status === "available" && (
                  <div className="space-y-4">
                    <Select
                      value={selectedVehicle}
                      onValueChange={setSelectedVehicle}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select vehicle" />
                      </SelectTrigger>
                      <SelectContent>
                        {mockVehicles.map((vehicle) => (
                          <SelectItem key={vehicle.id} value={vehicle.id}>
                            {vehicle.plateNumber} ({vehicle.type})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      onClick={() => handleAssignSlot(slot.id)}
                      disabled={!selectedVehicle}
                      className="w-full"
                    >
                      Assign Vehicle
                    </Button>
                  </div>
                )}
                {slot.status === "occupied" && isAdmin && (
                  <Button
                    variant="destructive"
                    onClick={() => handleEndParking(slot.id)}
                    className="w-full"
                  >
                    End Parking
                  </Button>
                )}
              </div>
            </DialogContent>
          </Dialog>
        ))}
      </div>
    </div>
  );
};