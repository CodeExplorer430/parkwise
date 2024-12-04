import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type ParkingSlot = {
  id: string;
  status: "available" | "occupied" | "reserved";
  type: "regular" | "vip" | "disabled";
};

const mockSlots: ParkingSlot[] = Array.from({ length: 20 }, (_, i) => ({
  id: `slot-${i + 1}`,
  status: Math.random() > 0.5 ? "available" : "occupied",
  type: i < 5 ? "vip" : i < 15 ? "regular" : "disabled",
}));

export const ParkingGrid = () => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 p-4">
      {mockSlots.map((slot) => (
        <Card
          key={slot.id}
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
      ))}
    </div>
  );
};