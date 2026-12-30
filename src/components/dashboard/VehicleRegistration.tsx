import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { ApiError, sessionsApi, typesApi, vehiclesApi } from "@/lib/api";
import { formatDuration, formatPeso, getPassCategoryLabel } from "@/lib/formatters";
import { DigitalPassModal } from "@/components/dashboard/DigitalPassModal";
import { VehicleFormDialog } from "@/components/dashboard/VehicleFormDialog";
import type { PassCategory, Vehicle } from "@/types/parking";
import { History, Pencil, QrCode, Trash2 } from "lucide-react";

export const VehicleRegistration = ({ isStaff = false }: { isStaff?: boolean }) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [formOpen, setFormOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Vehicle | null>(null);
  const [passTarget, setPassTarget] = useState<Vehicle | null>(null);

  const [plateNumber, setPlateNumber] = useState("");
  const [vehicleTypeId, setVehicleTypeId] = useState("motorcycle");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const [passCategory, setPassCategory] = useState<PassCategory>("guest");
  const [stickerNumber, setStickerNumber] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const { data: vehiclesData, isLoading } = useQuery({
    queryKey: ["vehicles"],
    queryFn: () => vehiclesApi.list(),
  });

  const { data: typesData } = useQuery({
    queryKey: ["types"],
    queryFn: () => typesApi.list(),
  });

  const { data: vehicleHistory, isLoading: historyLoading } = useQuery({
    queryKey: ["sessions", "plate", historyTarget?.plateNumber],
    queryFn: () => sessionsApi.list({ plate: historyTarget?.plateNumber }),
    enabled: Boolean(historyTarget),
  });

  const openCreate = () => {
    setEditingVehicle(null);
    setPlateNumber("");
    setVehicleTypeId("motorcycle");
    setBrand("");
    setModel("");
    setColor("");
    setPassCategory("guest");
    setStickerNumber("");
    setFormOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditingVehicle(v);
    setPlateNumber(v.plateNumber);
    setVehicleTypeId(v.vehicleTypeId);
    setBrand(v.brand);
    setModel(v.model);
    setColor(v.color);
    setPassCategory(v.passCategory);
    setStickerNumber(v.stickerNumber ?? "");
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const basePayload = {
        plateNumber: plateNumber.trim(),
        vehicleTypeId,
        brand: brand.trim(),
        model: model.trim(),
        color: color.trim(),
        passCategory,
        stickerNumber: passCategory === "sticker" ? stickerNumber.trim() : undefined,
      };
      if (editingVehicle) {
        await vehiclesApi.update({ id: editingVehicle.id, ...basePayload });
        toast({ title: "Vehicle updated", description: `${plateNumber.toUpperCase()} saved.` });
      } else {
        await vehiclesApi.create(basePayload);
        toast({ title: "Vehicle registered", description: "Added to the BCP ParkWise registry." });
      }
      await queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      setFormOpen(false);
    } catch (error) {
      toast({
        title: "Save failed",
        description: error instanceof ApiError ? error.message : "Could not save vehicle.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await vehiclesApi.remove(deleteTarget.id);
      await queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      toast({ title: "Vehicle removed", description: `${deleteTarget.plateNumber} deleted.` });
    } catch (error) {
      toast({
        title: "Delete failed",
        description: error instanceof ApiError ? error.message : "Could not delete vehicle.",
        variant: "destructive",
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  const vehicles = vehiclesData?.vehicles ?? [];

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle>{isStaff ? "Campus Vehicle Registry" : "My Registered Vehicles"}</CardTitle>
          <CardDescription>
            Manage LTO plate numbers, allowed BCP vehicle classes, sticker passes, and per-vehicle
            entry history
          </CardDescription>
        </div>
        <Button onClick={openCreate}>Register Vehicle</Button>
      </CardHeader>

      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        ) : vehicles.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground border border-dashed rounded-lg">
            No vehicles registered yet.
          </div>
        ) : (
          vehicles.map((vehicle) => (
            <div
              key={vehicle.id}
              className="p-4 border border-border rounded-lg bg-background/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-data font-bold text-foreground">{vehicle.plateNumber}</span>
                  <Badge variant="secondary">{vehicle.vehicleTypeName}</Badge>
                  <Badge variant="outline">{getPassCategoryLabel(vehicle.passCategory)}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {[vehicle.brand, vehicle.model, vehicle.color].filter(Boolean).join(" • ")}
                  {vehicle.stickerNumber ? ` • Sticker: ${vehicle.stickerNumber}` : ""}
                  {isStaff && vehicle.ownerName ? ` • Owner: ${vehicle.ownerName}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPassTarget(vehicle)}
                >
                  <QrCode className="h-4 w-4 mr-1" aria-hidden="true" />
                  QR Pass
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setHistoryTarget(vehicle)}
                >
                  <History className="h-4 w-4 mr-1" aria-hidden="true" />
                  History
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={`Edit vehicle ${vehicle.plateNumber}`}
                  onClick={() => openEdit(vehicle)}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </Button>
                {(user?.role === "admin" || vehicle.userId === user?.id) && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`Delete vehicle ${vehicle.plateNumber}`}
                    onClick={() => setDeleteTarget(vehicle)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </CardContent>

      <VehicleFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editingVehicle={editingVehicle}
        isStaff={isStaff}
        isSaving={isSaving}
        vehicleTypes={typesData?.vehicleTypes ?? []}
        plateNumber={plateNumber}
        vehicleTypeId={vehicleTypeId}
        brand={brand}
        model={model}
        color={color}
        passCategory={passCategory}
        stickerNumber={stickerNumber}
        onPlateChange={setPlateNumber}
        onTypeChange={setVehicleTypeId}
        onBrandChange={setBrand}
        onModelChange={setModel}
        onColorChange={setColor}
        onPassChange={setPassCategory}
        onStickerChange={setStickerNumber}
        onSubmit={handleSubmit}
      />

      {/* Accessible Delete Confirmation */}
      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove vehicle {deleteTarget?.plateNumber}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the vehicle from the campus registry. Past parking receipts remain
              preserved in campus audit logs.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Remove Vehicle</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Per-Vehicle History Modal */}
      <Dialog open={Boolean(historyTarget)} onOpenChange={(o) => !o && setHistoryTarget(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Parking History — <span className="font-data">{historyTarget?.plateNumber}</span>
            </DialogTitle>
            <DialogDescription>
              {historyTarget?.brand} {historyTarget?.model} ({historyTarget?.vehicleTypeName})
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-80 overflow-y-auto space-y-2.5">
            {historyLoading ? (
              <p className="text-sm text-muted-foreground py-4 text-center">Loading history...</p>
            ) : (vehicleHistory?.sessions ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center border border-dashed rounded-lg">
                No parking sessions recorded for this vehicle yet.
              </p>
            ) : (
              (vehicleHistory?.sessions ?? []).map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-lg border border-border flex items-center justify-between text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="font-data font-semibold">
                      {s.referenceNumber} • Bay {s.slotCode}
                    </div>
                    <div className="text-muted-foreground">
                      In: {s.entryTime} • {formatDuration(s.durationMinutes)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-data font-bold">{formatPeso(s.amountDue)}</div>
                    <Badge variant="outline" className="capitalize">
                      {s.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
      <DigitalPassModal vehicle={passTarget} onClose={() => setPassTarget(null)} />
    </Card>
  );
};
