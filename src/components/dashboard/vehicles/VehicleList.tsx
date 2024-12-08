import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { Vehicle } from "@/components/dashboard/parking/types";
import { useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface VehicleListProps {
  vehicles: Vehicle[];
  onVehicleDeleted: () => void;
}

export const VehicleList = ({ vehicles, onVehicleDeleted }: VehicleListProps) => {
  const [deleteVehicleId, setDeleteVehicleId] = useState<number | null>(null);
  const { toast } = useToast();

  const handleDeleteVehicle = async () => {
    if (!deleteVehicleId) return;

    try {
      const { error } = await supabase
        .from('vehicles')
        .delete()
        .eq('id', deleteVehicleId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Vehicle deleted successfully",
      });
      
      onVehicleDeleted();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete vehicle",
        variant: "destructive",
      });
    }
    
    setDeleteVehicleId(null);
  };

  if (!vehicles.length) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Registered Vehicles</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4">
          {vehicles.map((vehicle) => (
            <div
              key={vehicle.id}
              className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors"
            >
              <div>
                <p className="font-medium">{vehicle.plate_number}</p>
                <p className="text-sm text-gray-500">
                  {vehicle.model} - {vehicle.type} ({vehicle.color})
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="text-red-500 hover:text-red-700 hover:bg-red-50"
                onClick={() => setDeleteVehicleId(vehicle.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
      <ConfirmDialog
        isOpen={!!deleteVehicleId}
        onClose={() => setDeleteVehicleId(null)}
        onConfirm={handleDeleteVehicle}
        title="Delete Vehicle"
        description="Are you sure you want to delete this vehicle? This action cannot be undone."
      />
    </Card>
  );
};