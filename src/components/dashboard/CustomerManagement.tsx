import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const CustomerManagement = () => {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Customer Management</h1>
      <Card>
        <CardHeader>
          <CardTitle>Customer List</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Customer management content will go here</p>
        </CardContent>
      </Card>
    </div>
  );
};