import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const VehicleManagement = () => {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Vehicle Management</h1>
      <Card>
        <CardHeader>
          <CardTitle>Vehicle List</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Vehicle management content will go here</p>
        </CardContent>
      </Card>
    </div>
  );
};