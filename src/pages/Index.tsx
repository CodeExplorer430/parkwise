import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Car, Clock, CreditCard, Shield } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  const { data: feeStructures } = useQuery({
    queryKey: ['feeStructures'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fee_structures')
        .select('*');
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Header />
      <main className="pt-32 pb-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16 animate-fadeIn">
            <h1 className="text-5xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-gray-900 to-gray-600">
              Smart Parking Management
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Experience hassle-free parking with our intelligent management system. Real-time availability, secure payments, and seamless access.
            </p>
            <div className="flex justify-center gap-4">
              <Button
                size="lg"
                onClick={() => navigate("/signup")}
                className="animate-slideUp"
                style={{ animationDelay: "0.2s" }}
              >
                Get Started
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => navigate("/login")}
                className="animate-slideUp"
                style={{ animationDelay: "0.4s" }}
              >
                Sign In
              </Button>
            </div>
          </div>
          
          {/* Features Grid */}
          <div className="grid md:grid-cols-4 gap-8 mb-16 animate-fadeIn" style={{ animationDelay: "0.6s" }}>
            <div className="p-6 rounded-lg bg-white shadow-lg hover:shadow-xl transition-shadow">
              <div className="rounded-full p-3 bg-blue-100 w-fit mb-4">
                <Car className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold mb-4">Real-time Availability</h3>
              <p className="text-gray-600">Find available parking spots instantly with our real-time monitoring system.</p>
            </div>
            <div className="p-6 rounded-lg bg-white shadow-lg hover:shadow-xl transition-shadow">
              <div className="rounded-full p-3 bg-green-100 w-fit mb-4">
                <Clock className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-xl font-semibold mb-4">24/7 Access</h3>
              <p className="text-gray-600">Park your vehicle any time with our round-the-clock service.</p>
            </div>
            <div className="p-6 rounded-lg bg-white shadow-lg hover:shadow-xl transition-shadow">
              <div className="rounded-full p-3 bg-purple-100 w-fit mb-4">
                <CreditCard className="h-6 w-6 text-purple-600" />
              </div>
              <h3 className="text-xl font-semibold mb-4">Easy Payment</h3>
              <p className="text-gray-600">Convenient payment options with automated billing system.</p>
            </div>
            <div className="p-6 rounded-lg bg-white shadow-lg hover:shadow-xl transition-shadow">
              <div className="rounded-full p-3 bg-orange-100 w-fit mb-4">
                <Shield className="h-6 w-6 text-orange-600" />
              </div>
              <h3 className="text-xl font-semibold mb-4">Secure Parking</h3>
              <p className="text-gray-600">24/7 surveillance and security measures for your vehicle.</p>
            </div>
          </div>

          {/* Pricing Table */}
          <div className="bg-white rounded-xl shadow-xl p-8 animate-fadeIn" style={{ animationDelay: "0.8s" }}>
            <h2 className="text-3xl font-bold text-center mb-8">Parking Rates</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="px-6 py-3 text-left">Vehicle Type</th>
                    <th className="px-6 py-3 text-left">Base Rate</th>
                    <th className="px-6 py-3 text-left">Hourly Rate</th>
                    <th className="px-6 py-3 text-left">Max Daily</th>
                  </tr>
                </thead>
                <tbody>
                  {feeStructures?.map((fee) => (
                    <tr key={fee.id} className="border-b hover:bg-gray-50">
                      <td className="px-6 py-4">{fee.vehicle_type}</td>
                      <td className="px-6 py-4">₱{fee.base_rate.toFixed(2)}</td>
                      <td className="px-6 py-4">₱{fee.hourly_rate.toFixed(2)}</td>
                      <td className="px-6 py-4">₱{fee.max_daily.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;