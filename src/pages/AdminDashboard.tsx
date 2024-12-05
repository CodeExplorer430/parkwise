import { ParkingMetrics } from "@/components/dashboard/ParkingMetrics";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { UsageStats } from "@/components/dashboard/UsageStats";
import { CustomerStats } from "@/components/dashboard/CustomerStats";

const AdminDashboard = () => {
  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card shadow">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight">Analytics Overview</h1>
        </div>
      </header>
      <main className="p-4 sm:p-6 lg:p-8">
        <div className="space-y-6">
          <ParkingMetrics />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RevenueChart />
            <UsageStats />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CustomerStats />
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;