import { ParkingGrid } from "@/components/dashboard/ParkingGrid";
import { CustomerProfile } from "@/components/dashboard/CustomerProfile";
import { VehicleRegistration } from "@/components/dashboard/VehicleRegistration";
import { CustomerHistory } from "@/components/dashboard/CustomerHistory";
import { TypesManagement } from "@/components/dashboard/TypesManagement";

const Dashboard = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Dashboard
          </h1>
        </div>
      </header>
      <main>
        <div className="mx-auto max-w-7xl py-6 sm:px-6 lg:px-8">
          <div className="px-4 py-6 sm:px-0">
            <div className="mb-6">
              <h2 className="text-xl font-semibold mb-2">Parking Overview</h2>
              <p className="text-gray-600">Real-time view of all parking slots</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <CustomerProfile />
              <VehicleRegistration />
            </div>
            <div className="mb-6">
              <ParkingGrid />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <CustomerHistory />
              <TypesManagement />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;