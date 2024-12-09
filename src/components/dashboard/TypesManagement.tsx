import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Edit, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
  const [selectedVehicleType, setSelectedVehicleType] = useState<VehicleType | null>(null);
  const [selectedParkingType, setSelectedParkingType] = useState<ParkingType | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: vehicleTypes, isLoading: loadingVehicles } = useQuery({
    queryKey: ['vehicle-types'],
    queryFn: fetchVehicleTypes,
  });

  const { data: parkingTypes, isLoading: loadingParking } = useQuery({
    queryKey: ['parking-types'],
    queryFn: fetchParkingTypes,
  });

  const updateVehicleTypeMutation = useMutation({
    mutationFn: async (vehicleType: VehicleType) => {
      const { error } = await supabase
        .from('vehicle_types')
        .update({
          name: vehicleType.name,
          max_height: vehicleType.max_height,
          max_length: vehicleType.max_length,
          base_rate: vehicleType.base_rate,
        })
        .eq('id', vehicleType.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vehicle-types'] });
      toast({
        title: "Success",
        description: "Vehicle type updated successfully",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update vehicle type: " + error.message,
      });
    },
  });

  const updateParkingTypeMutation = useMutation({
    mutationFn: async (parkingType: ParkingType) => {
      const { error } = await supabase
        .from('parking_types')
        .update({
          name: parkingType.name,
          multiplier: parkingType.multiplier,
          description: parkingType.description,
          available_for: parkingType.available_for,
        })
        .eq('id', parkingType.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parking-types'] });
      toast({
        title: "Success",
        description: "Parking type updated successfully",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update parking type: " + error.message,
      });
    },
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
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      className="opacity-0 group-hover:opacity-100"
                      onClick={() => setSelectedVehicleType(type)}
                    >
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
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      className="opacity-0 group-hover:opacity-100"
                      onClick={() => setSelectedParkingType(type)}
                    >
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

      {/* Vehicle Type Edit Dialog */}
      <Dialog open={!!selectedVehicleType} onOpenChange={() => setSelectedVehicleType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Vehicle Type</DialogTitle>
            <DialogDescription>
              Make changes to the vehicle type here. Click save when you're done.
            </DialogDescription>
          </DialogHeader>
          {selectedVehicleType && (
            <form onSubmit={(e) => {
              e.preventDefault();
              updateVehicleTypeMutation.mutate(selectedVehicleType);
              setSelectedVehicleType(null);
            }}>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={selectedVehicleType.name}
                    onChange={(e) => setSelectedVehicleType({
                      ...selectedVehicleType,
                      name: e.target.value
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="baseRate">Base Rate (₱/hr)</Label>
                  <Input
                    id="baseRate"
                    type="number"
                    value={selectedVehicleType.base_rate}
                    onChange={(e) => setSelectedVehicleType({
                      ...selectedVehicleType,
                      base_rate: parseFloat(e.target.value)
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="maxHeight">Maximum Height (m)</Label>
                  <Input
                    id="maxHeight"
                    type="number"
                    value={selectedVehicleType.max_height || ''}
                    onChange={(e) => setSelectedVehicleType({
                      ...selectedVehicleType,
                      max_height: e.target.value ? parseFloat(e.target.value) : undefined
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="maxLength">Maximum Length (m)</Label>
                  <Input
                    id="maxLength"
                    type="number"
                    value={selectedVehicleType.max_length || ''}
                    onChange={(e) => setSelectedVehicleType({
                      ...selectedVehicleType,
                      max_length: e.target.value ? parseFloat(e.target.value) : undefined
                    })}
                  />
                </div>
              </div>
              <DialogFooter className="mt-4">
                <Button type="submit">Save changes</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Parking Type Edit Dialog */}
      <Dialog open={!!selectedParkingType} onOpenChange={() => setSelectedParkingType(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Parking Type</DialogTitle>
            <DialogDescription>
              Make changes to the parking type here. Click save when you're done.
            </DialogDescription>
          </DialogHeader>
          {selectedParkingType && (
            <form onSubmit={(e) => {
              e.preventDefault();
              updateParkingTypeMutation.mutate(selectedParkingType);
              setSelectedParkingType(null);
            }}>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={selectedParkingType.name}
                    onChange={(e) => setSelectedParkingType({
                      ...selectedParkingType,
                      name: e.target.value
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="multiplier">Rate Multiplier</Label>
                  <Input
                    id="multiplier"
                    type="number"
                    step="0.1"
                    value={selectedParkingType.multiplier}
                    onChange={(e) => setSelectedParkingType({
                      ...selectedParkingType,
                      multiplier: parseFloat(e.target.value)
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={selectedParkingType.description}
                    onChange={(e) => setSelectedParkingType({
                      ...selectedParkingType,
                      description: e.target.value
                    })}
                  />
                </div>
              </div>
              <DialogFooter className="mt-4">
                <Button type="submit">Save changes</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};