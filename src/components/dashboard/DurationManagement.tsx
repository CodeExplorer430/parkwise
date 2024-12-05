import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const DurationManagement = () => {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Duration Management</h1>
      <Card>
        <CardHeader>
          <CardTitle>Duration Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Duration management content will go here</p>
        </CardContent>
      </Card>
    </div>
  );
};