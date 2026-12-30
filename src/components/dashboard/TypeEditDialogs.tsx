import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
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
import type { ParkingType, VehicleType } from "@/types/parking";

export interface VtModalState {
  mode: "POST" | "PUT";
  item: VehicleType;
}

export interface PtModalState {
  mode: "POST" | "PUT";
  item: ParkingType;
}

export interface DeleteTargetState {
  entity: "vehicleType" | "parkingType";
  id: string;
  name: string;
}

interface TypeEditDialogsProps {
  vtModal: VtModalState | null;
  ptModal: PtModalState | null;
  deleteTarget: DeleteTargetState | null;
  isSaving: boolean;
  onVtChange: (next: VtModalState | null) => void;
  onPtChange: (next: PtModalState | null) => void;
  onDeleteClose: () => void;
  onSaveVt: (e: React.FormEvent) => void;
  onSavePt: (e: React.FormEvent) => void;
  onConfirmDelete: () => void;
}

export const TypeEditDialogs = ({
  vtModal,
  ptModal,
  deleteTarget,
  isSaving,
  onVtChange,
  onPtChange,
  onDeleteClose,
  onSaveVt,
  onSavePt,
  onConfirmDelete,
}: TypeEditDialogsProps) => (
  <>
    <Dialog open={Boolean(vtModal)} onOpenChange={(o) => !o && onVtChange(null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {vtModal?.mode === "POST" ? "Add Vehicle Type" : "Edit Vehicle Type"}
          </DialogTitle>
        </DialogHeader>
        {vtModal && (
          <form onSubmit={onSaveVt} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="vt-id">Key ID</Label>
                <Input
                  id="vt-id"
                  required
                  disabled={vtModal.mode === "PUT"}
                  className="font-data"
                  value={vtModal.item.id}
                  onChange={(e) =>
                    onVtChange({ ...vtModal, item: { ...vtModal.item, id: e.target.value } })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="vt-name">Display Name</Label>
                <Input
                  id="vt-name"
                  required
                  value={vtModal.item.name}
                  onChange={(e) =>
                    onVtChange({ ...vtModal, item: { ...vtModal.item, name: e.target.value } })
                  }
                />
              </div>
              <div className="col-span-2 space-y-1">
                <Label htmlFor="vt-desc">Description</Label>
                <Input
                  id="vt-desc"
                  value={vtModal.item.description}
                  onChange={(e) =>
                    onVtChange({
                      ...vtModal,
                      item: { ...vtModal.item, description: e.target.value },
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="vt-grace">Grace Period (mins)</Label>
                <Input
                  id="vt-grace"
                  type="number"
                  min={0}
                  max={180}
                  value={vtModal.item.graceMinutes}
                  onChange={(e) =>
                    onVtChange({
                      ...vtModal,
                      item: { ...vtModal.item, graceMinutes: Number(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="vt-base">Base Rate (₱)</Label>
                <Input
                  id="vt-base"
                  type="number"
                  min={0}
                  value={vtModal.item.baseRate}
                  onChange={(e) =>
                    onVtChange({
                      ...vtModal,
                      item: { ...vtModal.item, baseRate: Number(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="vt-hourly">Hourly Rate (₱)</Label>
                <Input
                  id="vt-hourly"
                  type="number"
                  min={0}
                  value={vtModal.item.hourlyRate}
                  onChange={(e) =>
                    onVtChange({
                      ...vtModal,
                      item: { ...vtModal.item, hourlyRate: Number(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="vt-cap">Daily Cap (₱)</Label>
                <Input
                  id="vt-cap"
                  type="number"
                  min={0}
                  value={vtModal.item.maxDaily}
                  onChange={(e) =>
                    onVtChange({
                      ...vtModal,
                      item: { ...vtModal.item, maxDaily: Number(e.target.value) },
                    })
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onVtChange(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>

    <Dialog open={Boolean(ptModal)} onOpenChange={(o) => !o && onPtChange(null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {ptModal?.mode === "POST" ? "Add Parking Bay Type" : "Edit Parking Bay Type"}
          </DialogTitle>
        </DialogHeader>
        {ptModal && (
          <form onSubmit={onSavePt} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="pt-id">Key ID</Label>
                <Input
                  id="pt-id"
                  required
                  disabled={ptModal.mode === "PUT"}
                  className="font-data"
                  value={ptModal.item.id}
                  onChange={(e) =>
                    onPtChange({ ...ptModal, item: { ...ptModal.item, id: e.target.value } })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="pt-mult">Rate Multiplier</Label>
                <Input
                  id="pt-mult"
                  type="number"
                  step="0.1"
                  min="0.5"
                  value={ptModal.item.multiplier}
                  onChange={(e) =>
                    onPtChange({
                      ...ptModal,
                      item: { ...ptModal.item, multiplier: Number(e.target.value) },
                    })
                  }
                />
              </div>
              <div className="col-span-2 space-y-1">
                <Label htmlFor="pt-name">Display Name</Label>
                <Input
                  id="pt-name"
                  required
                  value={ptModal.item.name}
                  onChange={(e) =>
                    onPtChange({ ...ptModal, item: { ...ptModal.item, name: e.target.value } })
                  }
                />
              </div>
              <div className="col-span-2 space-y-1">
                <Label htmlFor="pt-desc">Description</Label>
                <Input
                  id="pt-desc"
                  value={ptModal.item.description}
                  onChange={(e) =>
                    onPtChange({
                      ...ptModal,
                      item: { ...ptModal.item, description: e.target.value },
                    })
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onPtChange(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>

    <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && onDeleteClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {deleteTarget?.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            Types referenced by existing vehicles, bays, or historical sessions cannot be deleted.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirmDelete}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>
);
