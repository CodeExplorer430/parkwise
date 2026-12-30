import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { sessionsApi } from "@/lib/api";
import { GateTimeInForm } from "@/components/dashboard/GateTimeInForm";
import { GateTimeOutPanel } from "@/components/dashboard/GateTimeOutPanel";
import { LogIn, LogOut } from "lucide-react";

export const GateOperations = () => {
  const queryClient = useQueryClient();

  const { data: activeData } = useQuery({
    queryKey: ["sessions", "parked"],
    queryFn: () => sessionsApi.list({ status: "parked" }),
  });

  const invalidateParkingData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["slots"] }),
      queryClient.invalidateQueries({ queryKey: ["sessions"] }),
      queryClient.invalidateQueries({ queryKey: ["analytics"] }),
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    ]);
  };

  return (
    <Card className="border border-border bg-card">
      <CardHeader>
        <CardTitle>BCP Main Gate Operations</CardTitle>
        <CardDescription>
          Record vehicle Time-In (Guest Reference Number, BCP Sticker, or VIP) and process exit
          Time-Out with automatic ₱ calculation
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="time-in" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="time-in">
              <LogIn className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Gate Time-In
            </TabsTrigger>
            <TabsTrigger value="time-out">
              <LogOut className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Gate Time-Out ({activeData?.sessions.length ?? 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="time-in">
            <GateTimeInForm onSuccess={invalidateParkingData} />
          </TabsContent>

          <TabsContent value="time-out">
            <GateTimeOutPanel
              activeSessions={activeData?.sessions ?? []}
              onSuccess={invalidateParkingData}
            />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
