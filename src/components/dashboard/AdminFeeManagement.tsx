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
    field: "baseRate" | "hourlyRate" | "maxDaily" | "stickerDiscountPct",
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
        queryClient.invalidateQueries({ queryKey: ["slots"] }),
      ]);
      toast({
        title: "Fees updated",
        description: "Campus parking fee structures saved to MySQL.",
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
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle>Campus Fee Management (₱)</CardTitle>
          <CardDescription>Configure rates and BCP sticker discounts per wheel class</CardDescription>
        </div>
        <Button
          variant={isEditing ? "default" : "outline"}
          disabled={isSaving || isLoading}
          className={isEditing ? "bg-blue-800 hover:bg-blue-900" : ""}
          onClick={() => (isEditing ? void handleSave() : setIsEditing(true))}
        >
          {isSaving ? "Saving..." : isEditing ? "Save Rates" : "Edit Rates"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <p className="text-sm text-slate-500">Loading fee structures...</p>}
        {isError && (
          <div role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded">
            Failed to fetch fee structures from backend API.
          </div>
        )}
        {feeStructures.map((fee, index) => (
          <div key={fee.vehicleTypeId} className="p-4 border border-slate-200 rounded-lg space-y-3">
            <div className="font-semibold text-slate-900">{fee.vehicleTypeName}</div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label htmlFor={`base-${fee.vehicleTypeId}`}>Base (₱)</Label>
                <Input
                  id={`base-${fee.vehicleTypeId}`}
                  type="number"
                  min={0}
                  step="1"
                  value={fee.baseRate}
                  disabled={!isEditing}
                  onChange={(e) => updateFeeField(index, "baseRate", Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`hourly-${fee.vehicleTypeId}`}>Hourly (₱)</Label>
                <Input
                  id={`hourly-${fee.vehicleTypeId}`}
                  type="number"
                  min={0}
                  step="1"
                  value={fee.hourlyRate}
                  disabled={!isEditing}
                  onChange={(e) => updateFeeField(index, "hourlyRate", Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`max-${fee.vehicleTypeId}`}>Daily Cap (₱)</Label>
                <Input
                  id={`max-${fee.vehicleTypeId}`}
                  type="number"
                  min={0}
                  step="5"
                  value={fee.maxDaily}
                  disabled={!isEditing}
                  onChange={(e) => updateFeeField(index, "maxDaily", Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`disc-${fee.vehicleTypeId}`}>Sticker Disc (%)</Label>
                <Input
                  id={`disc-${fee.vehicleTypeId}`}
                  type="number"
                  min={0}
                  max={100}
                  step="5"
                  value={fee.stickerDiscountPct}
                  disabled={!isEditing}
                  onChange={(e) =>
                    updateFeeField(index, "stickerDiscountPct", Number(e.target.value))
                  }
                />
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};
