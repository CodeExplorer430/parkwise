import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Car } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const PLATE_NUMBER_REGEX = /^[A-Z0-9]{3,8}$/;

interface VehicleRegistrationFormProps {
  onVehicleRegistered: () => void;
}

export const VehicleRegistrationForm = ({ onVehicleRegistered }: VehicleRegistrationFormProps) => {
  const [plateNumber, setPlateNumber] = useState("");
  const [type, setType] = useState<"car" | "motorcycle" | "e-bike" | "truck">("car");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  const validatePlateNumber = async (plateNumber: string) => {
    if (!PLATE_NUMBER_REGEX.test(plateNumber)) {
      throw new Error("Invalid plate number format. Must be 3-8 characters, letters and numbers only.");
    }

    const { data: existingVehicle } = await supabase
      .from('vehicles')
      .select('id')
      .eq('plate_number', plateNumber)
      .single();

    if (existingVehicle) {
      throw new Error("A vehicle with this plate number already exists.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await validatePlateNumber(plateNumber.toUpperCase());
      
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('vehicles')
        .insert({
          plate_number: plateNumber.toUpperCase(),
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
      
      onVehicleRegistered();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to register vehicle. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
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
                onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                required
                placeholder="Enter plate number"
                className="uppercase"
                maxLength={8}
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
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Registering..." : "Register Vehicle"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};