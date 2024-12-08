import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Edit, Plus } from "lucide-react";

type VehicleType = {
  id: string;
  name: string;
  max_height?: number;
  max_length?: number;
  base_rate: number;
};

type ParkingType = {
  id: string;
  name: string;
  multiplier: number;
  description: string;
  available_for: string[];
};

const fetchVehicleTypes = async () => {
  const { data, error } = await supabase
    .from('vehicle_types')
    .select('*')
    .order('name');

  if (error) throw error;
  return data;
};

const fetchParkingTypes = async () => {
  const { data, error } = await supabase
    .from('parking_types')
    .select('*')
    .order('name');

  if (error) throw error;
  return data;
};

export const TypesManagement = () => {
  const { data: vehicleTypes, isLoading: loadingVehicles } = useQuery({
    queryKey: ['vehicle-types'],
    queryFn: fetchVehicleTypes,
  });

  const { data: parkingTypes, isLoading: loadingParking } = useQuery({
    queryKey: ['parking-types'],
    queryFn: fetchParkingTypes,
  });

  const renderSkeleton = () => (
    <div className="space-y-4">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="p-3 border rounded-lg">
          <Skeleton className="h-6 w-32 mb-2" />
          <Skeleton className="h-4 w-48" />
        </div>
      ))}
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Vehicle Types</h3>
          <Button size="sm" variant="outline">
            <Plus className="mr-2 h-4 w-4" />
            Add Type
          </Button>
        </div>
        <div className="space-y-4">
          {loadingVehicles ? (
            renderSkeleton()
          ) : (
            vehicleTypes?.map((type) => (
              <div
                key={type.id}
                className="p-3 border rounded-lg hover:bg-accent transition-colors group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{type.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">₱{type.base_rate}/hr</Badge>
                    <Button size="icon" variant="ghost" className="opacity-0 group-hover:opacity-100">
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  {type.max_height && (
                    <span className="mr-4">Height: {type.max_height}m</span>
                  )}
                  {type.max_length && (
                    <span>Length: {type.max_length}m</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Parking Types</h3>
          <Button size="sm" variant="outline">
            <Plus className="mr-2 h-4 w-4" />
            Add Type
          </Button>
        </div>
        <div className="space-y-4">
          {loadingParking ? (
            renderSkeleton()
          ) : (
            parkingTypes?.map((type) => (
              <div
                key={type.id}
                className="p-3 border rounded-lg hover:bg-accent transition-colors group"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{type.name}</span>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        type.multiplier > 1 && "border-purple-200 bg-purple-50"
                      )}
                    >
                      {type.multiplier}x rate
                    </Badge>
                    <Button size="icon" variant="ghost" className="opacity-0 group-hover:opacity-100">
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-2">
                  {type.description}
                </p>
                <div className="flex gap-2">
                  {type.available_for.map((vehicleType) => (
                    <Badge key={vehicleType} variant="secondary">
                      {vehicleType}
                    </Badge>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};