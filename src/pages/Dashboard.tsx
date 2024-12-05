import { CustomerProfile } from "@/components/dashboard/CustomerProfile";
import { VehicleRegistration } from "@/components/dashboard/VehicleRegistration";
import { CustomerHistory } from "@/components/dashboard/CustomerHistory";

const Dashboard = () => {
  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card shadow">
        <div className="px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight">My Dashboard</h1>
        </div>
      </header>
      <main className="p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <CustomerProfile />
          <VehicleRegistration />
        </div>
        <div className="mt-6">
          <CustomerHistory />
        </div>
      </main>
    </div>
  );
};

export default Dashboard;