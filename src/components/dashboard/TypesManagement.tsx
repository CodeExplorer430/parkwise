import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { ApiError, typesApi } from "@/lib/api";
import { formatPeso } from "@/lib/formatters";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { CampusSettingsCard } from "./CampusSettingsCard";
import {
  TypeEditDialogs,
  type DeleteTargetState,
  type PtModalState,
  type VtModalState,
} from "./TypeEditDialogs";
import { ZonesManagerCard } from "./ZonesManagerCard";

export const TypesManagement = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["types"],
    queryFn: () => typesApi.list(),
  });

  const [vtModal, setVtModal] = useState<VtModalState | null>(null);
  const [ptModal, setPtModal] = useState<PtModalState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTargetState | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["types"] }),
      queryClient.invalidateQueries({ queryKey: ["fees"] }),
      queryClient.invalidateQueries({ queryKey: ["public-types"] }),
    ]);
  };

  const handleSaveVt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vtModal) return;
    setIsSaving(true);
    try {
      await typesApi.saveVehicleType(vtModal.mode, vtModal.item);
      await invalidate();
      setVtModal(null);
      toast({ title: "Vehicle type saved" });
    } catch (err) {
      toast({
        title: "Save failed",
        description: err instanceof ApiError ? err.message : "Could not save vehicle type.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ptModal) return;
    setIsSaving(true);
    try {
      await typesApi.saveParkingType(ptModal.mode, ptModal.item);
      await invalidate();
      setPtModal(null);
      toast({ title: "Parking type saved" });
    } catch (err) {
      toast({
        title: "Save failed",
        description: err instanceof ApiError ? err.message : "Could not save parking type.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await typesApi.remove(deleteTarget.entity, deleteTarget.id);
      await invalidate();
      toast({ title: "Deleted", description: `${deleteTarget.name} removed.` });
    } catch (err) {
      toast({
        title: "Cannot delete",
        description: err instanceof ApiError ? err.message : "Record may currently be in use.",
        variant: "destructive",
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground border rounded-lg bg-card">
        Loading campus vehicle and bay classifications...
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div role="alert" className="p-4 border border-destructive/40 bg-destructive/10 rounded-lg text-sm text-destructive">
        Unable to load vehicle and parking types from backend API.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ZonesManagerCard isAdmin={isAdmin} vehicleTypes={data.vehicleTypes} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card className="border border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Allowed Vehicle Categories</CardTitle>
            <CardDescription>BCP Millionaire&apos;s Village rates, grace periods &amp; clearance</CardDescription>
          </div>
          {isAdmin && (
            <Button
              size="sm"
              onClick={() =>
                setVtModal({
                  mode: "POST",
                  item: {
                    id: "",
                    name: "",
                    description: "",
                    maxHeight: 2.0,
                    maxLength: 4.5,
                    graceMinutes: 15,
                    overstayThresholdMinutes: 240,
                    baseRate: 25,
                    hourlyRate: 15,
                    maxDaily: 150,
                    stickerDiscountPct: 50,
                  },
                })
              }
            >
              <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
              Add Type
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {data.vehicleTypes.map((type) => (
            <div key={type.id} className="p-3.5 border border-border rounded-lg space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">{type.name}</span>
                <div className="flex items-center gap-1.5">
                  <Badge variant="secondary" className="font-data">
                    {formatPeso(type.baseRate)} base
                  </Badge>
                  {isAdmin && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Edit ${type.name}`}
                        onClick={() => setVtModal({ mode: "PUT", item: { ...type } })}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${type.name}`}
                        onClick={() =>
                          setDeleteTarget({ entity: "vehicleType", id: type.id, name: type.name })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{type.description}</p>
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground font-data pt-0.5">
                <span>{type.graceMinutes}m grace</span>
                <span>+{formatPeso(type.hourlyRate)}/hr</span>
                <span>Cap {formatPeso(type.maxDaily)}</span>
                <span>Sticker {type.stickerDiscountPct}% off</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Campus Parking Bay Types</CardTitle>
            <CardDescription>Multipliers and eligible vehicle categories</CardDescription>
          </div>
          {isAdmin && (
            <Button
              size="sm"
              onClick={() =>
                setPtModal({
                  mode: "POST",
                  item: {
                    id: "",
                    name: "",
                    multiplier: 1.0,
                    description: "",
                    availableFor: ["motorcycle", "car_suv"],
                  },
                })
              }
            >
              <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
              Add Bay Type
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {data.parkingTypes.map((type) => (
            <div key={type.id} className="p-3.5 border border-border rounded-lg space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">{type.name}</span>
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline" className="font-data">
                    {type.multiplier}x rate
                  </Badge>
                  {isAdmin && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Edit ${type.name}`}
                        onClick={() => setPtModal({ mode: "PUT", item: { ...type } })}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${type.name}`}
                        onClick={() =>
                          setDeleteTarget({ entity: "parkingType", id: type.id, name: type.name })
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground">{type.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {type.availableFor.map((vt) => (
                  <Badge key={vt} variant="secondary" className="text-xs font-data">
                    {vt}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      </div>

      {isAdmin && <CampusSettingsCard />}

      <TypeEditDialogs
        vtModal={vtModal}
        ptModal={ptModal}
        deleteTarget={deleteTarget}
        isSaving={isSaving}
        onVtChange={setVtModal}
        onPtChange={setPtModal}
        onDeleteClose={() => setDeleteTarget(null)}
        onSaveVt={handleSaveVt}
        onSavePt={handleSavePt}
        onConfirmDelete={handleDelete}
      />
    </div>
  );
};
