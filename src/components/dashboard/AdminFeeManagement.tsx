import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";

type FeeStructure = {
  vehicleType: string;
  baseRate: number;
  hourlyRate: number;
  maxDaily: number;
};

const mockFeeStructures: FeeStructure[] = [
  {
    vehicleType: "car",
    baseRate: 50,
    hourlyRate: 30,
    maxDaily: 500,
  },
  {
    vehicleType: "motorcycle",
    baseRate: 30,
    hourlyRate: 20,
    maxDaily: 300,
  },
  {
    vehicleType: "truck",
    baseRate: 100,
    hourlyRate: 60,
    maxDaily: 800,
  },
];

export const AdminFeeManagement = () => {
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>(mockFeeStructures);
  const [isEditing, setIsEditing] = useState(false);
  const { toast } = useToast();

  const handleSave = () => {
    setIsEditing(false);
    toast({
      title: "Fee structure updated",
      description: "The new fee structure has been saved successfully.",
    });
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Fee Management</CardTitle>
        <Button
          variant={isEditing ? "outline" : "default"}
          onClick={() => isEditing ? handleSave() : setIsEditing(true)}
        >
          {isEditing ? "Save Changes" : "Edit Fees"}
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {feeStructures.map((fee, index) => (
            <div
              key={fee.vehicleType}
              className="p-4 border rounded-lg space-y-3"
            >
              <div className="font-medium capitalize">{fee.vehicleType}</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Base Rate (₱)</Label>
                  <Input
                    type="number"
                    value={fee.baseRate}
                    onChange={(e) => {
                      const newFees = [...feeStructures];
                      newFees[index].baseRate = Number(e.target.value);
                      setFeeStructures(newFees);
                    }}
                    disabled={!isEditing}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Hourly Rate (₱)</Label>
                  <Input
                    type="number"
                    value={fee.hourlyRate}
                    onChange={(e) => {
                      const newFees = [...feeStructures];
                      newFees[index].hourlyRate = Number(e.target.value);
                      setFeeStructures(newFees);
                    }}
                    disabled={!isEditing}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Max Daily (₱)</Label>
                  <Input
                    type="number"
                    value={fee.maxDaily}
                    onChange={(e) => {
                      const newFees = [...feeStructures];
                      newFees[index].maxDaily = Number(e.target.value);
                      setFeeStructures(newFees);
                    }}
                    disabled={!isEditing}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};