import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ParkingMetrics } from "@/components/dashboard/ParkingMetrics";
import { ReportsExportPanel } from "@/components/dashboard/ReportsExportPanel";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { UsageStats } from "@/components/dashboard/UsageStats";
import { CustomerStats } from "@/components/dashboard/CustomerStats";
import { AdminFeeManagement } from "@/components/dashboard/AdminFeeManagement";
import { TypesManagement } from "@/components/dashboard/TypesManagement";
import { ParkingGrid } from "@/components/dashboard/ParkingGrid";
import { GateOperations } from "@/components/dashboard/GateOperations";
import { CustomerHistory } from "@/components/dashboard/CustomerHistory";
import { CustomerManagement } from "@/components/dashboard/CustomerManagement";
import { analyticsApi } from "@/lib/api";
import type { ReportPeriod } from "@/types/parking";

const AdminDashboard = () => {
  const [period, setPeriod] = useState<ReportPeriod>("weekly");

  const { data: analytics } = useQuery({
    queryKey: ["analytics", period],
    queryFn: () => analyticsApi.get(period),
  });

  return (
    <div className="bg-background">
      <div className="bg-card border-b border-border">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Admin Command Console
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Bestlink College of the Philippines — Millionaire&apos;s Village Campus Parking
            Analytics, Rates &amp; User Administration
          </p>
        </div>
      </div>

      <main id="main-content" className="mx-auto max-w-7xl py-6 px-4 sm:px-6 lg:px-8 space-y-6">
        <ParkingMetrics period={period} />

        <Tabs defaultValue="analytics" className="space-y-6">
          <TabsList className="no-print flex flex-wrap h-auto gap-1 bg-muted/60 p-1">
            <TabsTrigger value="analytics">Reports &amp; Rates</TabsTrigger>
            <TabsTrigger value="gate">Gate Desk</TabsTrigger>
            <TabsTrigger value="slots">Bays</TabsTrigger>
            <TabsTrigger value="types">Types CRUD</TabsTrigger>
            <TabsTrigger value="customers">Users</TabsTrigger>
            <TabsTrigger value="history">Ledger</TabsTrigger>
          </TabsList>

          <TabsContent value="analytics" className="space-y-6">
            <ReportsExportPanel
              period={period}
              onPeriodChange={setPeriod}
              analytics={analytics}
            />
            <div className="grid grid-cols-1 lg:grid-cols-8 gap-6">
              <RevenueChart period={period} />
              <UsageStats period={period} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-8 gap-6">
              <CustomerStats period={period} />
              <div className="col-span-1 lg:col-span-4">
                <AdminFeeManagement />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="gate">
            <GateOperations />
          </TabsContent>

          <TabsContent value="slots">
            <ParkingGrid isStaff={true} />
          </TabsContent>

          <TabsContent value="types">
            <TypesManagement />
          </TabsContent>

          <TabsContent value="customers">
            <CustomerManagement />
          </TabsContent>

          <TabsContent value="history">
            <CustomerHistory isStaff={true} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default AdminDashboard;
