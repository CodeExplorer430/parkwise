import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { ApiError, slotsApi } from "@/lib/api";
import type { ParkingType, SlotZone } from "@/types/parking";
import { Plus } from "lucide-react";

interface AddBayDialogProps {
  zoneOptions: Array<{ value: SlotZone; label: string }>;
  parkingTypes: ParkingType[];
  onCreated: () => Promise<void>;
}

export const AddBayDialog = ({ zoneOptions, parkingTypes, onCreated }: AddBayDialogProps) => {
  const [open, setOpen] = useState(false);
  const [slotCode, setSlotCode] = useState("");
  const [zone, setZone] = useState<SlotZone>("motorcycle");
  const [parkingTypeId, setParkingTypeId] = useState("regular");
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const normalized = slotCode.trim().toUpperCase();
      await slotsApi.create({ slotCode: normalized, zone, parkingTypeId });
      await onCreated();
      setSlotCode("");
      setOpen(false);
      toast({ title: "Bay added", description: `Campus bay ${normalized} created.` });
    } catch (error) {
      toast({
        title: "Create failed",
        description: error instanceof ApiError ? error.message : "Could not create parking bay.",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="default">
          <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
          Add Bay
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Campus Parking Bay</DialogTitle>
          <DialogDescription>
            Register a new bay in the BCP Millionaire&apos;s Village lot inventory.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="new-bay-code">Bay Code</Label>
            <Input
              id="new-bay-code"
              required
              className="font-data uppercase"
              placeholder="e.g. M-11 or C-09"
              value={slotCode}
              onChange={(e) => setSlotCode(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-bay-zone">Campus Zone</Label>
            <Select value={zone} onValueChange={(v) => setZone(v as SlotZone)}>
              <SelectTrigger id="new-bay-zone">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {zoneOptions.map((z) => (
                  <SelectItem key={z.value} value={z.value}>
                    {z.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="new-bay-type">Bay Classification</Label>
            <Select value={parkingTypeId} onValueChange={setParkingTypeId}>
              <SelectTrigger id="new-bay-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {parkingTypes.map((pt) => (
                  <SelectItem key={pt.id} value={pt.id}>
                    {pt.name} ({pt.multiplier}x)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isCreating}>
              {isCreating ? "Creating..." : "Create Bay"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
