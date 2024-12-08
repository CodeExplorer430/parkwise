import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { VehicleRegistrationForm } from "./vehicles/VehicleRegistrationForm";
import { VehicleList } from "./vehicles/VehicleList";

export const VehicleRegistration = () => {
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

  return (
    <div className="space-y-6">
      <VehicleRegistrationForm onVehicleRegistered={refetch} />
      {vehicles && <VehicleList vehicles={vehicles} onVehicleDeleted={refetch} />}
    </div>
  );
};