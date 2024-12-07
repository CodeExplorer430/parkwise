import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Car } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export const VehicleRegistration = () => {
  const [plateNumber, setPlateNumber] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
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
        .insert([
          {
            plate_number: plateNumber,
            vehicle_type: vehicleType,
            brand,
            model,
            user_id: user?.id
          }
        ]);

      if (error) throw error;

      toast({
        title: "Success!",
        description: "Vehicle registered successfully.",
      });

      // Reset form
      setPlateNumber("");
      setVehicleType("");
      setBrand("");
      setModel("");
      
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
                <label htmlFor="vehicleType" className="text-sm font-medium">
                  Vehicle Type
                </label>
                <Input
                  id="vehicleType"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  required
                  placeholder="e.g. Sedan, SUV, etc."
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="brand" className="text-sm font-medium">
                  Brand
                </label>
                <Input
                  id="brand"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  required
                  placeholder="Enter vehicle brand"
                />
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
                      {vehicle.brand} {vehicle.model} - {vehicle.vehicle_type}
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