import { ParkingGrid } from "@/components/dashboard/ParkingGrid";
import { TypesManagement } from "@/components/dashboard/TypesManagement";
import { ParkingMetrics } from "@/components/dashboard/ParkingMetrics";
import { AdminFeeManagement } from "@/components/dashboard/AdminFeeManagement";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { UsageStats } from "@/components/dashboard/UsageStats";
import { CustomerStats } from "@/components/dashboard/CustomerStats";

const AdminDashboard = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Admin Dashboard
          </h1>
        </div>
      </header>
      <main>
        <div className="mx-auto max-w-7xl py-6 sm:px-6 lg:px-8">
          <div className="px-4 py-6 sm:px-0">
            <div className="mb-6">
              <ParkingMetrics />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-8 gap-6 mb-6">
              <div className="lg:col-span-4">
                <RevenueChart />
              </div>
              <div className="lg:col-span-4">
                <UsageStats />
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-8 gap-6 mb-6">
              <div className="lg:col-span-4">
                <CustomerStats />
              </div>
              <div className="lg:col-span-4">
                <AdminFeeManagement />
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <TypesManagement />
            </div>
            <div className="mb-6">
              <ParkingGrid isAdmin={true} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;