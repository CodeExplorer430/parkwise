import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PassCategory, Vehicle, VehicleType } from "@/types/parking";
import { Loader2 } from "lucide-react";

interface VehicleFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingVehicle: Vehicle | null;
  isStaff: boolean;
  isSaving: boolean;
  vehicleTypes: VehicleType[];
  plateNumber: string;
  vehicleTypeId: string;
  brand: string;
  model: string;
  color: string;
  passCategory: PassCategory;
  stickerNumber: string;
  onPlateChange: (v: string) => void;
  onTypeChange: (v: string) => void;
  onBrandChange: (v: string) => void;
  onModelChange: (v: string) => void;
  onColorChange: (v: string) => void;
  onPassChange: (v: PassCategory) => void;
  onStickerChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const VehicleFormDialog = ({
  open,
  onOpenChange,
  editingVehicle,
  isStaff,
  isSaving,
  vehicleTypes,
  plateNumber,
  vehicleTypeId,
  brand,
  model,
  color,
  passCategory,
  stickerNumber,
  onPlateChange,
  onTypeChange,
  onBrandChange,
  onModelChange,
  onColorChange,
  onPassChange,
  onStickerChange,
  onSubmit,
}: VehicleFormDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{editingVehicle ? "Edit Vehicle" : "Register Campus Vehicle"}</DialogTitle>
        <DialogDescription>
          Allowed on BCP Millionaire&apos;s Village Campus: bicycles/e-bikes, motorcycles,
          tricycles, cars/SUVs, and authorized school service vans.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="veh-plate">Plate / Tag Number</Label>
            <Input
              id="veh-plate"
              required
              className="font-data uppercase"
              placeholder="e.g. NGA-4821"
              value={plateNumber}
              onChange={(e) => onPlateChange(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="veh-type">Vehicle Category</Label>
            <Select value={vehicleTypeId} onValueChange={onTypeChange}>
              <SelectTrigger id="veh-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {vehicleTypes.map((vt) => (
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
              placeholder="Honda, Toyota, Yamaha"
              value={brand}
              onChange={(e) => onBrandChange(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="veh-model">Model</Label>
            <Input
              id="veh-model"
              required
              placeholder="Click 125i, Vios 1.3 XLE"
              value={model}
              onChange={(e) => onModelChange(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="veh-color">Color</Label>
            <Input
              id="veh-color"
              placeholder="Matte Black, Silver"
              value={color}
              onChange={(e) => onColorChange(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="veh-pass">Pass Category</Label>
            {isStaff ? (
              <Select value={passCategory} onValueChange={(v) => onPassChange(v as PassCategory)}>
                <SelectTrigger id="veh-pass">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="guest">Guest (No Sticker)</SelectItem>
                  <SelectItem value="sticker">With BCP Sticker</SelectItem>
                  <SelectItem value="vip">VIP Pass</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <Input
                id="veh-pass"
                disabled
                value={
                  passCategory === "sticker"
                    ? `With BCP Sticker (${stickerNumber || "Verified"})`
                    : passCategory === "vip"
                      ? "VIP Pass (Verified)"
                      : "Guest (Verified at Security Office)"
                }
              />
            )}
          </div>
          {isStaff && passCategory === "sticker" && (
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="veh-sticker">BCP Sticker Number</Label>
              <Input
                id="veh-sticker"
                required
                className="font-data uppercase"
                placeholder="BCP-MV-2026-0199"
                value={stickerNumber}
                onChange={(e) => onStickerChange(e.target.value)}
              />
            </div>
          )}
          {!isStaff && (
            <p className="text-[11px] text-muted-foreground sm:col-span-2">
              BCP Sticker &amp; VIP discounts are verified and activated by Campus Security staff.
            </p>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" aria-hidden="true" />}
            {isSaving ? "Saving..." : editingVehicle ? "Save Changes" : "Register Vehicle"}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
);
