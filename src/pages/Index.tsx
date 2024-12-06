import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();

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
              Streamline your parking operations with our intelligent management system. Real-time monitoring, automated billing, and seamless customer experience.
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
          
          <div className="grid md:grid-cols-3 gap-8 animate-fadeIn" style={{ animationDelay: "0.6s" }}>
            <div className="p-6 rounded-lg bg-white shadow-lg hover:shadow-xl transition-shadow">
              <h3 className="text-xl font-semibold mb-4">Real-time Monitoring</h3>
              <p className="text-gray-600">Track parking space availability and vehicle status in real-time.</p>
            </div>
            <div className="p-6 rounded-lg bg-white shadow-lg hover:shadow-xl transition-shadow">
              <h3 className="text-xl font-semibold mb-4">Smart Billing</h3>
              <p className="text-gray-600">Automated fee calculation based on duration and vehicle type.</p>
            </div>
            <div className="p-6 rounded-lg bg-white shadow-lg hover:shadow-xl transition-shadow">
              <h3 className="text-xl font-semibold mb-4">Analytics</h3>
              <p className="text-gray-600">Comprehensive reports and insights for better decision making.</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;