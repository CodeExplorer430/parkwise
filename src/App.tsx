import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Index from "./pages/Index";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import { AdminSidebar } from "./components/layout/AdminSidebar";
import { CustomerSidebar } from "./components/layout/CustomerSidebar";
import { ParkingGrid } from "./components/dashboard/ParkingGrid";
import { AdminFeeManagement } from "./components/dashboard/AdminFeeManagement";
import { CustomerProfile } from "./components/dashboard/CustomerProfile";
import { CustomerHistory } from "./components/dashboard/CustomerHistory";
import { VehicleManagement } from "./components/dashboard/VehicleManagement";
import { CustomerManagement } from "./components/dashboard/CustomerManagement";
import { DurationManagement } from "./components/dashboard/DurationManagement";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          
          {/* Customer Routes */}
          <Route path="/dashboard/*" element={
            <div className="flex min-h-screen bg-background">
              <CustomerSidebar />
              <div className="flex-1 p-8 overflow-auto">
                <Routes>
                  <Route index element={<Dashboard />} />
                  <Route path="profile" element={<CustomerProfile />} />
                  <Route path="history" element={<CustomerHistory />} />
                  <Route path="parking" element={<ParkingGrid />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </div>
            </div>
          } />

          {/* Admin Routes */}
          <Route path="/admin/*" element={
            <div className="flex min-h-screen bg-background">
              <AdminSidebar />
              <div className="flex-1 p-8 overflow-auto">
                <Routes>
                  <Route index element={<AdminDashboard />} />
                  <Route path="parking" element={<ParkingGrid isAdmin={true} />} />
                  <Route path="fees" element={<AdminFeeManagement />} />
                  <Route path="customers" element={<CustomerManagement />} />
                  <Route path="vehicles" element={<VehicleManagement />} />
                  <Route path="duration" element={<DurationManagement />} />
                  <Route path="*" element={<Navigate to="/admin" replace />} />
                </Routes>
              </div>
            </div>
          } />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;