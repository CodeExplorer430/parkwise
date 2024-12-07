import { useState } from "react";
import { ParkingSlotCard } from "./parking/ParkingSlotCard";
import { ParkingSlotDialog } from "./parking/ParkingSlotDialog";
import { useParking } from "./parking/useParking";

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
  } = useParking(isAdmin);

  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  if (!parkingSlots) return null;

  const currentSlot = parkingSlots.find(slot => slot.id === selectedSlot);

  return (
    <div className="space-y-4">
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