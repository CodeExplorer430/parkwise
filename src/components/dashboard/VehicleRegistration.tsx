import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ApiError, typesApi, vehiclesApi } from "@/lib/api";
import { getPassCategoryLabel } from "@/lib/formatters";
import type { PassCategory } from "@/types/parking";
import { Trash2 } from "lucide-react";

export const VehicleRegistration = ({ isStaff = false }: { isStaff?: boolean }) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isAdding, setIsAdding] = useState(false);
  const [plateNumber, setPlateNumber] = useState("");
  const [vehicleTypeId, setVehicleTypeId] = useState("2wheels");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const [passCategory, setPassCategory] = useState<PassCategory>("guest");
  const [stickerNumber, setStickerNumber] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const { data: vehiclesData, isLoading } = useQuery({
    queryKey: ["vehicles"],
    queryFn: () => vehiclesApi.list(),
  });

  const { data: typesData } = useQuery({
    queryKey: ["types"],
    queryFn: () => typesApi.list(),
  });

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await vehiclesApi.create({
        plateNumber: plateNumber.trim(),
        vehicleTypeId,
        brand: brand.trim(),
        model: model.trim(),
        color: color.trim(),
        passCategory,
        stickerNumber: passCategory === "sticker" ? stickerNumber.trim() : undefined,
      });
      await queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      setPlateNumber("");
      setBrand("");
      setModel("");
      setColor("");
      setStickerNumber("");
      setPassCategory("guest");
      setIsAdding(false);
      toast({
        title: "Vehicle registered",
        description: "Vehicle has been added to the BCP ParkWise registry.",
      });
    } catch (error) {
      toast({
        title: "Registration failed",
        description: error instanceof ApiError ? error.message : "Could not register vehicle.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: number, plate: string) => {
    if (!window.confirm(`Remove vehicle ${plate} from the registry?`)) {
      return;
    }
    setDeletingId(id);
    try {
      await vehiclesApi.remove(id);
      await queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      toast({ title: "Vehicle removed", description: `${plate} was deleted.` });
    } catch (error) {
      toast({
        title: "Delete failed",
        description: error instanceof ApiError ? error.message : "Could not delete vehicle.",
        variant: "destructive",
      });
    } finally {
      setDeletingId(null);
    }
  };

  const vehicles = vehiclesData?.vehicles ?? [];

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle>{isStaff ? "Campus Vehicle Registry" : "My Registered Vehicles"}</CardTitle>
          <CardDescription>
            Manage plate numbers, wheel classifications, and BCP sticker passes
          </CardDescription>
        </div>
        <Button
          onClick={() => setIsAdding((prev) => !prev)}
          variant={isAdding ? "outline" : "default"}
          className={!isAdding ? "bg-blue-800 hover:bg-blue-900" : ""}
        >
          {isAdding ? "Cancel" : "Register Vehicle"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {isAdding && (
          <form onSubmit={handleAddVehicle} className="p-4 border rounded-lg bg-slate-50 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="veh-plate">Plate Number</Label>
                <Input
                  id="veh-plate"
                  required
                  placeholder="e.g. NGA-4821"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="veh-type">Vehicle Wheel Class</Label>
                <Select value={vehicleTypeId} onValueChange={setVehicleTypeId}>
                  <SelectTrigger id="veh-type">
                    <SelectValue placeholder="Select wheel class" />
                  </SelectTrigger>
                  <SelectContent>
                    {(typesData?.vehicleTypes ?? []).map((vt) => (
                      <SelectItem key={vt.id} value={vt.id}>
                        {vt.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="veh-brand">Brand</Label>
                <Input
                  id="veh-brand"
                  placeholder="e.g. Honda, Toyota"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="veh-model">Model</Label>
                <Input
                  id="veh-model"
                  required
                  placeholder="e.g. Click 125i, Vios"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="veh-color">Color</Label>
                <Input
                  id="veh-color"
                  placeholder="e.g. Matte Black"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="veh-pass">Pass Category</Label>
                <Select
                  value={passCategory}
                  onValueChange={(value) => setPassCategory(value as PassCategory)}
                >
                  <SelectTrigger id="veh-pass">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="guest">Guest (No Sticker)</SelectItem>
                    <SelectItem value="sticker">With BCP Sticker</SelectItem>
                    {isStaff && <SelectItem value="vip">VIP Pass</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
              {passCategory === "sticker" && (
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="veh-sticker">BCP Sticker Number</Label>
                  <Input
                    id="veh-sticker"
                    required
                    placeholder="e.g. BCP-STK-2024-099"
                    value={stickerNumber}
                    onChange={(e) => setStickerNumber(e.target.value)}
                  />
                </div>
              )}
            </div>
            <Button type="submit" disabled={isSaving} className="bg-blue-800 hover:bg-blue-900">
              {isSaving ? "Saving..." : "Save Vehicle"}
            </Button>
          </form>
        )}

        {isLoading ? (
          <div className="py-6 text-center text-sm text-slate-500">Loading vehicles...</div>
        ) : vehicles.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500 border border-dashed rounded-lg">
            No vehicles registered yet.
          </div>
        ) : (
          <div className="space-y-3">
            {vehicles.map((vehicle) => (
              <div
                key={vehicle.id}
                className="p-4 border border-slate-200 rounded-lg bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{vehicle.plateNumber}</span>
                    <Badge variant="secondary">{vehicle.vehicleTypeName}</Badge>
                    <Badge variant="outline">{getPassCategoryLabel(vehicle.passCategory)}</Badge>
                  </div>
                  <p className="text-sm text-slate-600">
                    {[vehicle.brand, vehicle.model, vehicle.color].filter(Boolean).join(" • ")}
                    {vehicle.stickerNumber ? ` • Sticker: ${vehicle.stickerNumber}` : ""}
                    {isStaff && vehicle.ownerName ? ` • Owner: ${vehicle.ownerName}` : ""}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`Delete vehicle ${vehicle.plateNumber}`}
                  disabled={deletingId === vehicle.id}
                  onClick={() => handleDelete(vehicle.id, vehicle.plateNumber)}
                >
                  <Trash2 className="h-4 w-4 text-red-600" aria-hidden="true" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
