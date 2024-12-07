import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ParkingSlot } from "./types";

type ParkingSlotCardProps = {
  slot: ParkingSlot;
  calculateDuration: (entryTime?: Date) => number;
  onClick: () => void;
};

export const ParkingSlotCard = ({ slot, calculateDuration, onClick }: ParkingSlotCardProps) => {
  return (
    <Card
      onClick={onClick}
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
  );
};