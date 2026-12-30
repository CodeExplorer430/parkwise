import { useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Car, Clock, ShieldCheck, Ticket } from "lucide-react";

const wheelClasses = [
  { label: "2 Wheels", detail: "Motorcycles & Scooters", rate: "₱20 base", img: "/images/2wheel.jpg" },
  { label: "3 Wheels", detail: "Tricycles & E-Trikes", rate: "₱30 base", img: "/images/3wheel.jpg" },
  { label: "4 Wheels", detail: "Cars, SUVs & Vans", rate: "₱40 base", img: "/images/4wheel.jpg" },
  { label: "6+ Wheels", detail: "Trucks & Campus Buses", rate: "₱80 base", img: "/images/8wheel.jpg" },
];

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50/70 via-white to-slate-50">
      <Header />
      <main className="pt-28 pb-16 px-4">
        <div className="container mx-auto max-w-6xl">
          <section className="text-center mb-16">
            <img
              src="/bcp-logo.png"
              alt="Bestlink College of the Philippines Official Seal"
              className="h-24 w-24 mx-auto mb-5 object-contain drop-shadow-sm"
            />
            <Badge className="mb-4 bg-blue-100 text-blue-900 hover:bg-blue-100 border border-blue-200">
              Bestlink College of the Philippines — Millionaire&apos;s Village Campus
            </Badge>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 mb-5">
              ParkWise Campus Parking Management
            </h1>
            <p className="text-lg text-slate-600 mb-8 max-w-2xl mx-auto">
              Real-time bay tracking, BCP Sticker, VIP, and Guest Reference Number gate
              operations, and automated Philippine Peso (₱) duration billing built for campus
              attendants, students, faculty, and visitors.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button
                size="lg"
                className="bg-blue-800 hover:bg-blue-900"
                onClick={() => navigate("/login")}
              >
                Open Campus Portal
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate("/signup")}>
                Create Driver Account
              </Button>
            </div>
          </section>

          <section aria-label="Core capabilities" className="grid md:grid-cols-3 gap-6 mb-16">
            <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-sm">
              <Ticket className="h-8 w-8 text-blue-800 mb-3" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-slate-900 mb-2">
                Sticker, VIP &amp; Guest Gate Flows
              </h2>
              <p className="text-sm text-slate-600">
                Fast gate check-in and check-out supporting BCP campus vehicle stickers, VIP
                exemptions, and automatic Reference Numbers for walk-in visitors.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-sm">
              <Clock className="h-8 w-8 text-blue-800 mb-3" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-slate-900 mb-2">
                Automated ₱ Duration Billing
              </h2>
              <p className="text-sm text-slate-600">
                Server-side duration calculation by wheel category, sticker discount percentage,
                bay multiplier, and daily cap — zero manual math at exit.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-sm">
              <ShieldCheck className="h-8 w-8 text-blue-800 mb-3" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-slate-900 mb-2">
                XAMPP &amp; Ubuntu LAMP Ready
              </h2>
              <p className="text-sm text-slate-600">
                Powered by React, TypeScript, Tailwind CSS, vanilla PHP 8+ PDO, and MySQL/MariaDB
                for reliable local campus operation without cloud lock-in.
              </p>
            </div>
          </section>

          <section aria-label="Supported vehicle classes" className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                  <Car className="h-6 w-6 text-blue-800" aria-hidden="true" />
                  Supported Campus Vehicle Categories
                </h2>
                <p className="text-sm text-slate-600">
                  Dedicated bays across 2-wheel, 3–4-wheel, 6+-wheel, VIP, and PWD zones
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {wheelClasses.map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl overflow-hidden bg-white border border-slate-200 shadow-sm"
                >
                  <img
                    src={item.img}
                    alt={item.label}
                    className="h-36 w-full object-cover bg-slate-100"
                  />
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold text-slate-900">{item.label}</h3>
                      <Badge variant="secondary">{item.rate}</Badge>
                    </div>
                    <p className="text-xs text-slate-600">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <footer className="border-t border-slate-200 pt-6 text-center text-xs text-slate-500">
            ParkWise — Bestlink College of the Philippines (BCP) Millionaire&apos;s Village Campus •
            Origin: BSIT CCS1201/ADV02 Introduction to Human Computer Interaction (Sept–Dec 2024)
          </footer>
        </div>
      </main>
    </div>
  );
};

export default Index;
