import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

type ParkingSlot = {
  id: string;
  status: "available" | "occupied" | "reserved";
  type: "regular" | "vip" | "disabled";
  vehicleId?: string;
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
}));

export const ParkingGrid = () => {
  const [slots, setSlots] = useState<ParkingSlot[]>(mockSlots);
  const [selectedVehicle, setSelectedVehicle] = useState<string>("");

  const handleAssignSlot = (slotId: string) => {
    if (!selectedVehicle) return;

    setSlots(
      slots.map((slot) =>
        slot.id === slotId
          ? { ...slot, status: "occupied", vehicleId: selectedVehicle }
          : slot
      )
    );
    setSelectedVehicle("");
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
                </div>
              </Card>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Manage Parking Slot {slot.id}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Current Status</label>
                  <p className="text-sm">{slot.status}</p>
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
              </div>
            </DialogContent>
          </Dialog>
        ))}
      </div>
    </div>
  );
};