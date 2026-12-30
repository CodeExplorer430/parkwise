import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ParkingMetrics } from "@/components/dashboard/ParkingMetrics";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { UsageStats } from "@/components/dashboard/UsageStats";
import { CustomerStats } from "@/components/dashboard/CustomerStats";
import { AdminFeeManagement } from "@/components/dashboard/AdminFeeManagement";
import { TypesManagement } from "@/components/dashboard/TypesManagement";
import { ParkingGrid } from "@/components/dashboard/ParkingGrid";
import { GateOperations } from "@/components/dashboard/GateOperations";
import { CustomerHistory } from "@/components/dashboard/CustomerHistory";

const AdminDashboard = () => {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Admin Command Console
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Bestlink College of the Philippines — Millionaire&apos;s Village Campus Parking Analytics
            &amp; Administration
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-7xl py-6 px-4 sm:px-6 lg:px-8 space-y-6">
        <ParkingMetrics />

        <Tabs defaultValue="analytics" className="space-y-6">
          <TabsList className="flex flex-wrap h-auto gap-1">
            <TabsTrigger value="analytics">Analytics &amp; Fees</TabsTrigger>
            <TabsTrigger value="gate">Gate Operations</TabsTrigger>
            <TabsTrigger value="slots">Manage Bays</TabsTrigger>
            <TabsTrigger value="types">Vehicle &amp; Bay Types</TabsTrigger>
            <TabsTrigger value="history">All Sessions</TabsTrigger>
          </TabsList>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-8 gap-6">
              <RevenueChart />
              <UsageStats />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-8 gap-6">
              <CustomerStats />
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

          <TabsContent value="history">
            <CustomerHistory isStaff={true} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default AdminDashboard;
