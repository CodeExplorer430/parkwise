import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Vehicle = {
  id: string;
  plateNumber: string;
  type: string;
  model: string;
  color: string;
};

const mockVehicles: Vehicle[] = [
  {
    id: "1",
    plateNumber: "ABC-123",
    type: "car",
    model: "Toyota Camry",
    color: "Silver",
  },
];

export const VehicleRegistration = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>(mockVehicles);
  const [newVehicle, setNewVehicle] = useState<Partial<Vehicle>>({});
  const [isAdding, setIsAdding] = useState(false);

  const handleAddVehicle = () => {
    if (newVehicle.plateNumber && newVehicle.type && newVehicle.model) {
      setVehicles([
        ...vehicles,
        {
          id: Date.now().toString(),
          plateNumber: newVehicle.plateNumber,
          type: newVehicle.type,
          model: newVehicle.model,
          color: newVehicle.color || "",
        },
      ]);
      setNewVehicle({});
      setIsAdding(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Registered Vehicles</CardTitle>
        <Button onClick={() => setIsAdding(!isAdding)}>
          {isAdding ? "Cancel" : "Add Vehicle"}
        </Button>
      </CardHeader>
      <CardContent>
        {isAdding && (
          <div className="mb-6 p-4 border rounded-lg space-y-4">
            <div className="space-y-2">
              <Label htmlFor="plateNumber">Plate Number</Label>
              <Input
                id="plateNumber"
                value={newVehicle.plateNumber || ""}
                onChange={(e) =>
                  setNewVehicle({ ...newVehicle, plateNumber: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="type">Vehicle Type</Label>
              <Select
                value={newVehicle.type}
                onValueChange={(value) =>
                  setNewVehicle({ ...newVehicle, type: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="car">Car</SelectItem>
                  <SelectItem value="motorcycle">Motorcycle</SelectItem>
                  <SelectItem value="truck">Truck</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              <Input
                id="model"
                value={newVehicle.model || ""}
                onChange={(e) =>
                  setNewVehicle({ ...newVehicle, model: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">Color</Label>
              <Input
                id="color"
                value={newVehicle.color || ""}
                onChange={(e) =>
                  setNewVehicle({ ...newVehicle, color: e.target.value })
                }
              />
            </div>
            <Button onClick={handleAddVehicle} className="w-full">
              Register Vehicle
            </Button>
          </div>
        )}
        <div className="space-y-4">
          {vehicles.map((vehicle) => (
            <div
              key={vehicle.id}
              className="p-4 border rounded-lg hover:bg-accent transition-colors"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h4 className="font-semibold">{vehicle.plateNumber}</h4>
                  <p className="text-sm text-muted-foreground">
                    {vehicle.model} - {vehicle.color}
                  </p>
                </div>
                <Button variant="outline" size="sm">
                  View History
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};