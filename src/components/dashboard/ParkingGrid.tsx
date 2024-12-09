import { useState } from "react";
import { ParkingSlotCard } from "./parking/ParkingSlotCard";
import { ParkingSlotDialog } from "./parking/ParkingSlotDialog";
import { useParking } from "./parking/useParking";
import { Badge } from "@/components/ui/badge";

export const ParkingGrid = ({ isAdmin = false }) => {
  const {
    vehicles,
    parkingSlots,
    selectedVehicle,
    setSelectedVehicle,
    calculateDuration,
    calculateFee,
    handleAssignSlot,
    handleEndParking,
    isLoading,
  } = useParking(isAdmin);

  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 p-4 animate-pulse">
        {[...Array(10)].map((_, i) => (
          <div key={i} className="h-32 bg-gray-200 rounded-lg" />
        ))}
      </div>
    );
  }

  if (!parkingSlots) return null;

  const currentSlot = parkingSlots.find(slot => slot.id === selectedSlot);
  
  // Calculate statistics
  const totalSlots = parkingSlots.length;
  const availableSlots = parkingSlots.filter(slot => slot.status === "available").length;
  const occupiedSlots = parkingSlots.filter(slot => slot.status === "occupied").length;
  const reservedSlots = parkingSlots.filter(slot => slot.status === "reserved").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 p-4 bg-white rounded-lg shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Total:</span>
          <Badge variant="secondary">{totalSlots}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Available:</span>
          <Badge variant="secondary" className="bg-green-100">{availableSlots}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Occupied:</span>
          <Badge variant="secondary" className="bg-red-100">{occupiedSlots}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Reserved:</span>
          <Badge variant="secondary" className="bg-yellow-100">{reservedSlots}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 p-4">
        {parkingSlots.map((slot) => (
          <ParkingSlotCard
            key={slot.id}
            slot={slot}
            calculateDuration={calculateDuration}
            onClick={() => setSelectedSlot(slot.id)}
          />
        ))}
      </div>

      {currentSlot && (
        <ParkingSlotDialog
          slot={currentSlot}
          isAdmin={isAdmin}
          vehicles={vehicles}
          selectedVehicle={selectedVehicle}
          onVehicleSelect={setSelectedVehicle}
          onAssignSlot={() => handleAssignSlot(currentSlot.id)}
          onEndParking={() => handleEndParking(currentSlot.id)}
          calculateDuration={calculateDuration}
          calculateFee={calculateFee}
          open={!!selectedSlot}
          onOpenChange={(open) => !open && setSelectedSlot(null)}
        />
      )}
    </div>
  );
};