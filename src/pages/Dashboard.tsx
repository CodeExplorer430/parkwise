import { CustomerProfile } from "@/components/dashboard/CustomerProfile";
import { VehicleRegistration } from "@/components/dashboard/VehicleRegistration";
import { CustomerHistory } from "@/components/dashboard/CustomerHistory";

const Dashboard = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            My Dashboard
          </h1>
        </div>
      </header>
      <main>
        <div className="mx-auto max-w-7xl py-6">
          <div className="px-4 py-6 sm:px-0">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <div className="bg-white p-6 rounded-lg shadow">
                <CustomerProfile />
              </div>
              <div className="bg-white p-6 rounded-lg shadow">
                <VehicleRegistration />
              </div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <CustomerHistory />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;