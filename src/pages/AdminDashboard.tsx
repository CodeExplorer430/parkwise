import { ParkingMetrics } from "@/components/dashboard/ParkingMetrics";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { UsageStats } from "@/components/dashboard/UsageStats";
import { CustomerStats } from "@/components/dashboard/CustomerStats";

const AdminDashboard = () => {
  return (
    <div className="min-h-screen bg-background">
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Analytics Overview</h1>
        </div>
        <div className="space-y-8">
          <ParkingMetrics />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-card rounded-lg shadow">
              <RevenueChart />
            </div>
            <div className="bg-card rounded-lg shadow">
              <UsageStats />
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-card rounded-lg shadow">
              <CustomerStats />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;