import { useEffect, useState } from "react";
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
import type { ParkingType, ParkingZone } from "@/types/parking";
import { Layers, Plus } from "lucide-react";

interface AddBayDialogProps {
  zones: ParkingZone[];
  parkingTypes: ParkingType[];
  onCreated: () => Promise<void>;
}

export const AddBayDialog = ({ zones, parkingTypes, onCreated }: AddBayDialogProps) => {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [slotCode, setSlotCode] = useState("");
  const [prefix, setPrefix] = useState("N-");
  const [startNumber, setStartNumber] = useState("1");
  const [count, setCount] = useState("5");
  const [padWidth, setPadWidth] = useState("2");
  const [zone, setZone] = useState<string>(zones[0]?.id ?? "motorcycle");
  const [parkingTypeId, setParkingTypeId] = useState(parkingTypes[0]?.id ?? "regular");
  const [floorLevel, setFloorLevel] = useState("Ground Lot");
  const [notes, setNotes] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (zones.length > 0 && !zones.some((z) => z.id === zone)) {
      setZone(zones[0].id);
    }
  }, [zones, zone]);

  useEffect(() => {
    if (parkingTypes.length > 0 && !parkingTypes.some((pt) => pt.id === parkingTypeId)) {
      setParkingTypeId(parkingTypes[0].id);
    }
  }, [parkingTypes, parkingTypeId]);

  const previewFirst = `${prefix.trim().toUpperCase()}${String(Math.max(1, Number(startNumber) || 1)).padStart(
    Math.max(1, Math.min(4, Number(padWidth) || 2)),
    "0"
  )}`;
  const safeCount = Math.max(1, Math.min(50, Number(count) || 1));
  const previewLast = `${prefix.trim().toUpperCase()}${String(
    Math.max(1, Number(startNumber) || 1) + safeCount - 1
  ).padStart(Math.max(1, Math.min(4, Number(padWidth) || 2)), "0")}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      if (mode === "bulk") {
        const res = await slotsApi.bulkCreate({
          prefix: prefix.trim().toUpperCase(),
          startNumber: Math.max(1, Number(startNumber) || 1),
          count: safeCount,
          padWidth: Math.max(1, Math.min(4, Number(padWidth) || 2)),
          zone,
          parkingTypeId,
          floorLevel: floorLevel.trim() || "Ground Lot",
          notes: notes.trim(),
        });
        await onCreated();
        setOpen(false);
        toast({ title: `${res.createdCount} bays generated`, description: res.message });
      } else {
        const normalized = slotCode.trim().toUpperCase();
        await slotsApi.create({
          slotCode: normalized,
          zone,
          parkingTypeId,
          floorLevel: floorLevel.trim() || "Ground Lot",
          notes: notes.trim(),
        });
        await onCreated();
        setSlotCode("");
        setNotes("");
        setOpen(false);
        toast({ title: "Bay added", description: `Campus bay ${normalized} created.` });
      }
    } catch (error) {
      toast({
        title: "Create failed",
        description: error instanceof ApiError ? error.message : "Could not create parking bay(s).",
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
          Add Bay(s)
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Campus Parking Bays</DialogTitle>
          <DialogDescription>
            Create a single bay or bulk-generate an entire row in any dynamic campus zone.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            size="sm"
            variant={mode === "single" ? "default" : "outline"}
            onClick={() => setMode("single")}
          >
            <Plus className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            Single Bay
          </Button>
          <Button
            type="button"
            size="sm"
            variant={mode === "bulk" ? "default" : "outline"}
            onClick={() => setMode("bulk")}
          >
            <Layers className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            Bulk Generate Row
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "single" ? (
            <div className="space-y-1.5">
              <Label htmlFor="new-bay-code">Bay Code</Label>
              <Input
                id="new-bay-code"
                required
                className="font-data uppercase"
                placeholder="e.g. M-11 or EV-01"
                value={slotCode}
                onChange={(e) => setSlotCode(e.target.value)}
              />
            </div>
          ) : (
            <div className="space-y-2.5 rounded-lg border border-border bg-muted/30 p-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="bulk-prefix" className="text-xs">Prefix</Label>
                  <Input
                    id="bulk-prefix"
                    required
                    className="font-data uppercase h-9"
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="bulk-start" className="text-xs">Start #</Label>
                  <Input
                    id="bulk-start"
                    type="number"
                    min={1}
                    max={999}
                    className="font-data h-9"
                    value={startNumber}
                    onChange={(e) => setStartNumber(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="bulk-count" className="text-xs">Count (1–50)</Label>
                  <Input
                    id="bulk-count"
                    type="number"
                    min={1}
                    max={50}
                    className="font-data h-9"
                    value={count}
                    onChange={(e) => setCount(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  Preview: <strong className="font-data text-foreground">{previewFirst}</strong> to{" "}
                  <strong className="font-data text-foreground">{previewLast}</strong> ({safeCount} bays)
                </span>
                <label className="inline-flex items-center gap-1.5">
                  Pad:
                  <Input
                    type="number"
                    min={1}
                    max={4}
                    aria-label="Zero padding width"
                    className="w-12 h-7 font-data text-xs px-1.5"
                    value={padWidth}
                    onChange={(e) => setPadWidth(e.target.value)}
                  />
                </label>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-bay-zone">Campus Zone</Label>
              <Select value={zone} onValueChange={setZone}>
                <SelectTrigger id="new-bay-zone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {zones.map((z) => (
                    <SelectItem key={z.id} value={z.id}>
                      {z.name}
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="new-bay-floor">Floor / Section</Label>
              <Input
                id="new-bay-floor"
                placeholder="e.g. Ground Lot, Covered Annex"
                value={floorLevel}
                onChange={(e) => setFloorLevel(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="new-bay-notes">Bay Notes (Optional)</Label>
              <Input
                id="new-bay-notes"
                placeholder="e.g. Near Gate 2, Shaded"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isCreating}>
              {isCreating
                ? "Creating..."
                : mode === "bulk"
                  ? `Generate ${safeCount} Bays`
                  : "Create Bay"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
