import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type VehicleType = {
  id: string;
  name: string;
  maxHeight?: number;
  maxLength?: number;
  baseRate: number;
};

type ParkingType = {
  id: string;
  name: string;
  multiplier: number;
  description: string;
  availableFor: string[];
};

const mockVehicleTypes: VehicleType[] = [
  {
    id: "car",
    name: "Car",
    maxHeight: 2.1,
    maxLength: 5,
    baseRate: 50,
  },
  {
    id: "motorcycle",
    name: "Motorcycle",
    maxHeight: 1.5,
    maxLength: 2.5,
    baseRate: 30,
  },
  {
    id: "truck",
    name: "Truck",
    maxHeight: 4.5,
    maxLength: 12,
    baseRate: 100,
  },
];

const mockParkingTypes: ParkingType[] = [
  {
    id: "regular",
    name: "Regular",
    multiplier: 1,
    description: "Standard parking space",
    availableFor: ["car", "motorcycle"],
  },
  {
    id: "vip",
    name: "VIP",
    multiplier: 1.5,
    description: "Premium parking space with extra width",
    availableFor: ["car"],
  },
  {
    id: "disabled",
    name: "Disabled",
    multiplier: 1,
    description: "Accessible parking space",
    availableFor: ["car", "motorcycle"],
  },
];

export const TypesManagement = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card className="p-4">
        <h3 className="text-lg font-semibold mb-4">Vehicle Types</h3>
        <div className="space-y-4">
          {mockVehicleTypes.map((type) => (
            <div
              key={type.id}
              className="p-3 border rounded-lg hover:bg-accent transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">{type.name}</span>
                <Badge variant="secondary">₱{type.baseRate}/hr</Badge>
              </div>
              <div className="text-sm text-muted-foreground">
                {type.maxHeight && (
                  <span className="mr-4">Height: {type.maxHeight}m</span>
                )}
                {type.maxLength && (
                  <span>Length: {type.maxLength}m</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="text-lg font-semibold mb-4">Parking Types</h3>
        <div className="space-y-4">
          {mockParkingTypes.map((type) => (
            <div
              key={type.id}
              className="p-3 border rounded-lg hover:bg-accent transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">{type.name}</span>
                <Badge
                  variant="outline"
                  className={cn(
                    type.multiplier > 1 && "border-purple-200 bg-purple-50"
                  )}
                >
                  {type.multiplier}x rate
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-2">
                {type.description}
              </p>
              <div className="flex gap-2">
                {type.availableFor.map((vehicleType) => (
                  <Badge key={vehicleType} variant="secondary">
                    {vehicleType}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};