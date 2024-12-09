import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ParkingSlot, Vehicle } from "./types";

export const useParking = (isAdmin: boolean) => {
  const [selectedVehicle, setSelectedVehicle] = useState<string>("");
  const { toast } = useToast();

  const { data: vehicles, isLoading: loadingVehicles } = useQuery({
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

  const { data: parkingSlots, isLoading: loadingSlots, refetch: refetchSlots } = useQuery({
    queryKey: ['parking_slots'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('parking_slots')
        .select('*')
        .order('id');
      
      if (error) throw error;
      return data as ParkingSlot[];
    },
  });

  // Set up real-time subscription
  useEffect(() => {
    const channel = supabase
      .channel('parking_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'parking_slots',
        },
        () => {
          refetchSlots();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetchSlots]);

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
          vehicle_id: parseInt(selectedVehicle),
          entry_time: new Date().toISOString(),
        })
        .eq('id', slotId);

      if (error) throw error;

      toast({
        title: "Success!",
        description: "Parking slot booked successfully.",
      });

      setSelectedVehicle("");
    } catch (error) {
      console.error('Error assigning slot:', error);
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
    } catch (error) {
      console.error('Error ending parking:', error);
      toast({
        title: "Error",
        description: "Failed to end parking session. Please try again.",
        variant: "destructive",
      });
    }
  };

  return {
    vehicles,
    parkingSlots,
    selectedVehicle,
    setSelectedVehicle,
    calculateDuration,
    calculateFee,
    handleAssignSlot,
    handleEndParking,
    isLoading: loadingVehicles || loadingSlots,
  };
};