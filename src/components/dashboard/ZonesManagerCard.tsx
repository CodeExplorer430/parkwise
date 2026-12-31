import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { useToast } from "@/hooks/use-toast";
import { ApiError, zonesApi } from "@/lib/api";
import type { ParkingZone, VehicleType } from "@/types/parking";
import { MapPin, Pencil, Plus, Shield, Trash2 } from "lucide-react";

interface ZonesManagerCardProps {
  isAdmin: boolean;
  vehicleTypes: VehicleType[];
}

export const ZonesManagerCard = ({ isAdmin, vehicleTypes }: ZonesManagerCardProps) => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data } = useQuery({ queryKey: ["zones"], queryFn: () => zonesApi.list() });

  const [modal, setModal] = useState<{ mode: "POST" | "PUT"; item: ParkingZone } | null>(null);
  const [deleteZone, setDeleteZone] = useState<ParkingZone | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["zones"] }),
      queryClient.invalidateQueries({ queryKey: ["slots"] }),
      queryClient.invalidateQueries({ queryKey: ["public-occupancy"] }),
    ]);
  };

  const toggleVehicleClass = (vtId: string) => {
    if (!modal) return;
    const current = modal.item.allowedVehicleTypes;
    const next = current.includes(vtId) ? current.filter((x) => x !== vtId) : [...current, vtId];
    setModal({ ...modal, item: { ...modal.item, allowedVehicleTypes: next } });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal) return;
    setIsSaving(true);
    try {
      await zonesApi.save(modal.mode, modal.item);
      await invalidate();
      setModal(null);
      toast({ title: "Campus zone saved", description: `${modal.item.name} is now live.` });
    } catch (err) {
      toast({
        title: "Save failed",
        description: err instanceof ApiError ? err.message : "Could not save parking zone.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteZone) return;
    try {
      await zonesApi.remove(deleteZone.id);
      await invalidate();
      toast({ title: "Zone deleted", description: `${deleteZone.name} removed.` });
    } catch (err) {
      toast({
        title: "Cannot delete zone",
        description: err instanceof ApiError ? err.message : "Reassign or delete bays in this zone first.",
        variant: "destructive",
      });
    } finally {
      setDeleteZone(null);
    }
  };

  const zones = data?.zones ?? [];

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
            Dynamic Campus Parking Zones
          </CardTitle>
          <CardDescription>
            Add, rename, or configure zone-to-vehicle routing rules for auto-assign, Live Bays &amp; Kiosk
          </CardDescription>
        </div>
        {isAdmin && (
          <Button
            size="sm"
            onClick={() =>
              setModal({
                mode: "POST",
                item: {
                  id: "",
                  name: "",
                  description: "",
                  colorHex: "#0B2A5B",
                  allowedVehicleTypes: [vehicleTypes[0]?.id ?? "car_suv"],
                  vipOnly: false,
                  sortOrder: (zones.length + 1) * 10,
                },
              })
            }
          >
            <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
            Add Zone
          </Button>
        )}
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {zones.map((z) => (
          <div key={z.id} className="p-3.5 border border-border rounded-lg space-y-2 bg-card">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: z.colorHex || "#0B2A5B" }}
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-sm text-foreground truncate">{z.name}</span>
                </div>
                <div className="text-[11px] font-data text-muted-foreground mt-0.5">
                  {z.id} • {z.totalBays ?? 0} bays ({z.availableBays ?? 0} open)
                </div>
              </div>
              {isAdmin && (
                <div className="flex items-center gap-0.5 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Edit zone ${z.name}`}
                    onClick={() => setModal({ mode: "PUT", item: { ...z } })}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Delete zone ${z.name}`}
                    onClick={() => setDeleteZone(z)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />
                  </Button>
                </div>
              )}
            </div>
            {z.description && <p className="text-xs text-muted-foreground">{z.description}</p>}
            <div className="flex flex-wrap gap-1">
              {z.vipOnly && (
                <Badge variant="default" className="text-[10px] gap-1">
                  <Shield className="h-2.5 w-2.5" aria-hidden="true" />
                  VIP / Staff Only
                </Badge>
              )}
              {z.allowedVehicleTypes.map((vt) => (
                <Badge key={vt} variant="secondary" className="text-[10px] font-data">
                  {vt}
                </Badge>
              ))}
            </div>
          </div>
        ))}
      </CardContent>

      <Dialog open={Boolean(modal)} onOpenChange={(open) => !open && setModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{modal?.mode === "POST" ? "Create Campus Parking Zone" : "Edit Campus Parking Zone"}</DialogTitle>
            <DialogDescription>
              Zones control auto-assign routing, bay map tabs, and Kiosk occupancy cards.
            </DialogDescription>
          </DialogHeader>
          {modal && (
            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="zone-id">Zone ID (slug)</Label>
                  <Input
                    id="zone-id"
                    required
                    disabled={modal.mode === "PUT"}
                    className="font-data lowercase"
                    placeholder="e.g. north_annex"
                    value={modal.item.id}
                    onChange={(e) => setModal({ ...modal, item: { ...modal.item, id: e.target.value } })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="zone-order">Display Order</Label>
                  <Input
                    id="zone-order"
                    type="number"
                    min={1}
                    max={999}
                    value={modal.item.sortOrder}
                    onChange={(e) =>
                      setModal({ ...modal, item: { ...modal.item, sortOrder: Number(e.target.value) || 10 } })
                    }
                  />
                </div>
              </div>
              <div className="grid grid-cols-4 gap-3">
                <div className="col-span-3 space-y-1">
                  <Label htmlFor="zone-name">Display Name</Label>
                  <Input
                    id="zone-name"
                    required
                    placeholder="e.g. North Covered Annex"
                    value={modal.item.name}
                    onChange={(e) => setModal({ ...modal, item: { ...modal.item, name: e.target.value } })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="zone-color">Accent</Label>
                  <Input
                    id="zone-color"
                    type="color"
                    className="h-10 p-1 cursor-pointer"
                    value={modal.item.colorHex}
                    onChange={(e) => setModal({ ...modal, item: { ...modal.item, colorHex: e.target.value } })}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="zone-desc">Description</Label>
                <Input
                  id="zone-desc"
                  placeholder="Optional location details for attendants & drivers"
                  value={modal.item.description}
                  onChange={(e) => setModal({ ...modal, item: { ...modal.item, description: e.target.value } })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Allowed Vehicle Classes (Auto-Assign &amp; Reservations)</Label>
                <div className="flex flex-wrap gap-1.5">
                  {vehicleTypes.map((vt) => {
                    const active = modal.item.allowedVehicleTypes.includes(vt.id);
                    return (
                      <Button
                        key={vt.id}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "outline"}
                        className="h-8 text-xs"
                        onClick={() => toggleVehicleClass(vt.id)}
                      >
                        {vt.name}
                      </Button>
                    );
                  })}
                </div>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2">
                <div>
                  <Label htmlFor="zone-vip-only" className="text-xs font-semibold">
                    VIP / Staff-Only Zone
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Blocks regular drivers from self-reserving or auto-assigning into this zone
                  </p>
                </div>
                <Switch
                  id="zone-vip-only"
                  checked={modal.item.vipOnly}
                  onCheckedChange={(checked) => setModal({ ...modal, item: { ...modal.item, vipOnly: checked } })}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save Zone"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deleteZone)} onOpenChange={(open) => !open && setDeleteZone(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete zone {deleteZone?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Empty zones can be removed immediately. Zones with existing bays must have their bays moved or deleted first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()}>Delete Zone</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};
