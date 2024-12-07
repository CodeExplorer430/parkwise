import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

type ParkingSlot = {
  id: string;
  status: "available" | "occupied" | "reserved";
  type: "regular" | "vip" | "disabled";
  vehicleId?: string;
  entryTime?: Date;
  duration?: number;
};

type Vehicle = {
  id: number;
  plate_number: string;
  type: "car" | "motorcycle" | "e-bike" | "truck";
  model: string;
  color: string;
};

export const ParkingGrid = ({ isAdmin = false }) => {
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<string>("");
  const { toast } = useToast();

  const { data: vehicles } = useQuery({
    queryKey: ['vehicles'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .eq('user_id', user?.id);
      
      if (error) throw error;
      return data as Vehicle[];
    },
  });

  const { data: parkingSlots, refetch: refetchSlots } = useQuery({
    queryKey: ['parking_slots'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('parking_slots')
        .select('*');
      
      if (error) throw error;
      return data as ParkingSlot[];
    },
  });

  useEffect(() => {
    if (parkingSlots) {
      setSlots(parkingSlots);
    }
  }, [parkingSlots]);

  const calculateDuration = (entryTime?: Date) => {
    if (!entryTime) return 0;
    const now = new Date();
    const diff = now.getTime() - new Date(entryTime).getTime();
    return Math.round(diff / (1000 * 60));
  };

  const calculateFee = (duration: number, type: string) => {
    const baseRate = type === "vip" ? 50 : 30;
    const hourlyRate = type === "vip" ? 100 : 60;
    const hours = Math.ceil(duration / 60);
    return baseRate + (hours * hourlyRate);
  };

  const handleAssignSlot = async (slotId: string) => {
    if (!selectedVehicle) return;

    try {
      const { error } = await supabase
        .from('parking_slots')
        .update({
          status: 'occupied',
          vehicle_id: parseInt(selectedVehicle), // Convert string to number
          entry_time: new Date().toISOString(),
        })
        .eq('id', slotId);

      if (error) throw error;

      toast({
        title: "Success!",
        description: "Parking slot booked successfully.",
      });

      refetchSlots();
      setSelectedVehicle("");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to book parking slot. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleEndParking = async (slotId: string) => {
    try {
      const { error } = await supabase
        .from('parking_slots')
        .update({
          status: 'available',
          vehicle_id: null,
          entry_time: null,
        })
        .eq('id', slotId);

      if (error) throw error;

      toast({
        title: "Success!",
        description: "Parking session ended successfully.",
      });

      refetchSlots();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to end parking session. Please try again.",
        variant: "destructive",
      });
    }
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
                  {slot.entryTime && (
                    <div className="mt-2">
                      <Badge variant="secondary">
                        {calculateDuration(slot.entryTime)} mins
                      </Badge>
                    </div>
                  )}
                </div>
              </Card>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Manage Parking Slot {slot.id}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <p className="text-sm font-medium">Current Status: {slot.status}</p>
                  {slot.entryTime && (
                    <>
                      <p className="text-sm">
                        Entry Time: {new Date(slot.entryTime).toLocaleString()}
                      </p>
                      <p className="text-sm">
                        Duration: {calculateDuration(slot.entryTime)} minutes
                      </p>
                      <p className="text-sm font-semibold">
                        Current Fee: ₱{calculateFee(calculateDuration(slot.entryTime), slot.type)}
                      </p>
                    </>
                  )}
                </div>
                {slot.status === "available" && vehicles && vehicles.length > 0 && (
                  <div className="space-y-4">
                    <Select
                      value={selectedVehicle}
                      onValueChange={setSelectedVehicle}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select vehicle" />
                      </SelectTrigger>
                      <SelectContent>
                        {vehicles.map((vehicle) => (
                          <SelectItem key={vehicle.id} value={vehicle.id.toString()}>
                            {vehicle.plate_number} ({vehicle.type})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      onClick={() => handleAssignSlot(slot.id)}
                      disabled={!selectedVehicle}
                      className="w-full"
                    >
                      Book Parking Slot
                    </Button>
                  </div>
                )}
                {slot.status === "occupied" && isAdmin && (
                  <Button
                    variant="destructive"
                    onClick={() => handleEndParking(slot.id)}
                    className="w-full"
                  >
                    End Parking
                  </Button>
                )}
              </div>
            </DialogContent>
          </Dialog>
        ))}
      </div>
    </div>
  );
};