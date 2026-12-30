import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ApiError, feesApi } from "@/lib/api";
import type { FeeStructure } from "@/types/parking";

export const AdminFeeManagement = () => {
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["fees"],
    queryFn: () => feesApi.list(),
  });

  useEffect(() => {
    if (data?.fees) {
      setFeeStructures(data.fees);
    }
  }, [data]);

  const updateFeeField = (
    index: number,
    field: "graceMinutes" | "baseRate" | "hourlyRate" | "maxDaily" | "stickerDiscountPct",
    value: number
  ) => {
    setFeeStructures((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await feesApi.update(feeStructures);
      setFeeStructures(res.fees);
      setIsEditing(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["fees"] }),
        queryClient.invalidateQueries({ queryKey: ["types"] }),
        queryClient.invalidateQueries({ queryKey: ["public-types"] }),
        queryClient.invalidateQueries({ queryKey: ["slots"] }),
      ]);
      toast({
        title: "Rates saved",
        description: "Campus grace periods, ₱ fees, and sticker discounts updated.",
      });
    } catch (error) {
      toast({
        title: "Update failed",
        description: error instanceof ApiError ? error.message : "Could not save fee structures.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="border border-border bg-card">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle>Time-Based Rates &amp; Grace Periods (₱)</CardTitle>
          <CardDescription>
            Configure free drop-off grace windows, ₱ rates, and BCP sticker discounts
          </CardDescription>
        </div>
        <Button
          variant={isEditing ? "default" : "outline"}
          disabled={isSaving || isLoading}
          onClick={() => (isEditing ? void handleSave() : setIsEditing(true))}
        >
          {isSaving ? "Saving..." : isEditing ? "Save Rates" : "Edit Rates"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading && <p className="text-sm text-muted-foreground">Loading fee structures...</p>}
        {isError && (
          <div role="alert" className="text-sm text-destructive bg-destructive/10 border border-destructive/40 p-3 rounded">
            Failed to fetch fee structures from backend API.
          </div>
        )}
        {feeStructures.map((fee, index) => (
          <div key={fee.vehicleTypeId} className="p-3.5 border border-border rounded-lg space-y-2.5">
            <div className="font-semibold text-sm text-foreground">{fee.vehicleTypeName}</div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="space-y-1">
                <Label htmlFor={`grace-${fee.vehicleTypeId}`} className="text-xs">Grace (m)</Label>
                <Input
                  id={`grace-${fee.vehicleTypeId}`}
                  type="number"
                  min={0}
                  max={180}
                  className="font-data"
                  value={fee.graceMinutes}
                  disabled={!isEditing}
                  onChange={(e) => updateFeeField(index, "graceMinutes", Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`base-${fee.vehicleTypeId}`} className="text-xs">Base (₱)</Label>
                <Input
                  id={`base-${fee.vehicleTypeId}`}
                  type="number"
                  min={0}
                  className="font-data"
                  value={fee.baseRate}
                  disabled={!isEditing}
                  onChange={(e) => updateFeeField(index, "baseRate", Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`hourly-${fee.vehicleTypeId}`} className="text-xs">Hourly (₱)</Label>
                <Input
                  id={`hourly-${fee.vehicleTypeId}`}
                  type="number"
                  min={0}
                  className="font-data"
                  value={fee.hourlyRate}
                  disabled={!isEditing}
                  onChange={(e) => updateFeeField(index, "hourlyRate", Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`max-${fee.vehicleTypeId}`} className="text-xs">Cap (₱)</Label>
                <Input
                  id={`max-${fee.vehicleTypeId}`}
                  type="number"
                  min={0}
                  className="font-data"
                  value={fee.maxDaily}
                  disabled={!isEditing}
                  onChange={(e) => updateFeeField(index, "maxDaily", Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`disc-${fee.vehicleTypeId}`} className="text-xs">Sticker %</Label>
                <Input
                  id={`disc-${fee.vehicleTypeId}`}
                  type="number"
                  min={0}
                  max={100}
                  className="font-data"
                  value={fee.stickerDiscountPct}
                  disabled={!isEditing}
                  onChange={(e) => updateFeeField(index, "stickerDiscountPct", Number(e.target.value))}
                />
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};
