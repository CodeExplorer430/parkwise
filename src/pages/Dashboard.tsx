import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth";
import { GateOperations } from "@/components/dashboard/GateOperations";
import { ParkingGrid } from "@/components/dashboard/ParkingGrid";
import { VehicleRegistration } from "@/components/dashboard/VehicleRegistration";
import { CustomerProfile } from "@/components/dashboard/CustomerProfile";
import { CustomerHistory } from "@/components/dashboard/CustomerHistory";
import { TypesManagement } from "@/components/dashboard/TypesManagement";
import { ParkingMetrics } from "@/components/dashboard/ParkingMetrics";

const Dashboard = () => {
  const { user } = useAuth();
  const isStaff = user?.role === "admin" || user?.role === "attendant";

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {isStaff ? "Campus Gate & Attendant Portal" : "Campus Driver Portal"}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Bestlink College of the Philippines — Millionaire&apos;s Village Campus
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-7xl py-6 px-4 sm:px-6 lg:px-8 space-y-6">
        {isStaff && <ParkingMetrics />}

        <Tabs defaultValue={isStaff ? "gate" : "slots"} className="space-y-6">
          <TabsList className="flex flex-wrap h-auto gap-1">
            {isStaff && <TabsTrigger value="gate">Gate Time-In / Time-Out</TabsTrigger>}
            <TabsTrigger value="slots">Live Parking Bays</TabsTrigger>
            <TabsTrigger value="vehicles">Vehicles</TabsTrigger>
            <TabsTrigger value="history">Session History</TabsTrigger>
            <TabsTrigger value="rates">Rates &amp; Zones</TabsTrigger>
            <TabsTrigger value="profile">My Profile</TabsTrigger>
          </TabsList>

          {isStaff && (
            <TabsContent value="gate" className="space-y-6">
              <GateOperations />
            </TabsContent>
          )}

          <TabsContent value="slots">
            <ParkingGrid isStaff={isStaff} />
          </TabsContent>

          <TabsContent value="vehicles">
            <VehicleRegistration isStaff={isStaff} />
          </TabsContent>

          <TabsContent value="history">
            <CustomerHistory isStaff={isStaff} />
          </TabsContent>

          <TabsContent value="rates">
            <TypesManagement />
          </TabsContent>

          <TabsContent value="profile">
            <CustomerProfile />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Dashboard;
