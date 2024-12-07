import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Car } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const VehicleRegistration = () => {
  const [plateNumber, setPlateNumber] = useState("");
  const [type, setType] = useState<"car" | "motorcycle" | "e-bike" | "truck">("car");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const { toast } = useToast();

  const { data: vehicles, refetch } = useQuery({
    queryKey: ['vehicles'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .eq('user_id', user?.id);
      
      if (error) throw error;
      return data;
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('vehicles')
        .insert({
          plate_number: plateNumber,
          type,
          model,
          color,
          user_id: user?.id
        });

      if (error) throw error;

      toast({
        title: "Success!",
        description: "Vehicle registered successfully.",
      });

      // Reset form
      setPlateNumber("");
      setType("car");
      setModel("");
      setColor("");
      
      // Refresh vehicle list
      refetch();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to register vehicle. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Car className="h-6 w-6" />
            Register New Vehicle
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="plateNumber" className="text-sm font-medium">
                  Plate Number
                </label>
                <Input
                  id="plateNumber"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                  required
                  placeholder="Enter plate number"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="type" className="text-sm font-medium">
                  Vehicle Type
                </label>
                <Select value={type} onValueChange={(value: "car" | "motorcycle" | "e-bike" | "truck") => setType(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select vehicle type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="car">Car</SelectItem>
                    <SelectItem value="motorcycle">Motorcycle</SelectItem>
                    <SelectItem value="e-bike">E-Bike</SelectItem>
                    <SelectItem value="truck">Truck</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label htmlFor="model" className="text-sm font-medium">
                  Model
                </label>
                <Input
                  id="model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  required
                  placeholder="Enter vehicle model"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="color" className="text-sm font-medium">
                  Color
                </label>
                <Input
                  id="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  required
                  placeholder="Enter vehicle color"
                />
              </div>
            </div>
            <Button type="submit" className="w-full">
              Register Vehicle
            </Button>
          </form>
        </CardContent>
      </Card>

      {vehicles && vehicles.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Registered Vehicles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {vehicles.map((vehicle) => (
                <div
                  key={vehicle.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div>
                    <p className="font-medium">{vehicle.plate_number}</p>
                    <p className="text-sm text-gray-500">
                      {vehicle.model} - {vehicle.type} ({vehicle.color})
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};