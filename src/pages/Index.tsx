import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { typesApi } from "@/lib/api";
import { formatPeso } from "@/lib/formatters";
import type { VehicleType } from "@/types/parking";
import { ArrowRight, Check, Clock, MapPin, ShieldCheck, Ticket } from "lucide-react";

const FALLBACK_VEHICLE_TYPES: VehicleType[] = [
  {
    id: "bicycle_ebike",
    name: "Bicycle / E-Bike",
    description: "Student & staff bicycles, folding bikes, and 2-wheel campus e-bikes",
    maxHeight: 1.5,
    maxLength: 2.1,
    graceMinutes: 60,
    overstayThresholdMinutes: 480,
    baseRate: 5,
    hourlyRate: 5,
    maxDaily: 20,
    stickerDiscountPct: 100,
  },
  {
    id: "motorcycle",
    name: "Motorcycle / Scooter (2 Wheels)",
    description: "Commuter motorcycles and scooters under 400cc",
    maxHeight: 1.6,
    maxLength: 2.4,
    graceMinutes: 15,
    overstayThresholdMinutes: 240,
    baseRate: 20,
    hourlyRate: 10,
    maxDaily: 80,
    stickerDiscountPct: 50,
  },
  {
    id: "tricycle_etrike",
    name: "Tricycle / E-Trike (3 Wheels)",
    description: "Drop-off tricycles and subdivision electric trikes",
    maxHeight: 2.0,
    maxLength: 3.1,
    graceMinutes: 15,
    overstayThresholdMinutes: 180,
    baseRate: 25,
    hourlyRate: 15,
    maxDaily: 120,
    stickerDiscountPct: 50,
  },
  {
    id: "car_suv",
    name: "Car / Sedan / SUV (4 Wheels)",
    description: "Private sedans, hatchbacks, crossovers, and family AUVs/SUVs",
    maxHeight: 2.15,
    maxLength: 5.1,
    graceMinutes: 15,
    overstayThresholdMinutes: 240,
    baseRate: 40,
    hourlyRate: 20,
    maxDaily: 220,
    stickerDiscountPct: 50,
  },
  {
    id: "van_service",
    name: "School Service / Utility Van",
    description: "Authorized student shuttle vans and campus supply light vans (L300/HiAce)",
    maxHeight: 2.45,
    maxLength: 5.6,
    graceMinutes: 30,
    overstayThresholdMinutes: 240,
    baseRate: 60,
    hourlyRate: 25,
    maxDaily: 300,
    stickerDiscountPct: 50,
  },
];

const Index = () => {
  const navigate = useNavigate();
  const { data } = useQuery({
    queryKey: ["public-types"],
    queryFn: () => typesApi.list(),
    retry: false,
  });

  const vehicleTypes = data?.vehicleTypes?.length ? data.vehicleTypes : FALLBACK_VEHICLE_TYPES;

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />

      <main id="main-content" className="flex-1">
        {/* Editorial Institutional Hero with Official BCP MV Campus Photo */}
        <section className="border-b border-border bg-card">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground leading-[1.08]">
                  Campus parking operations built for Bestlink College — Millionaire&apos;s Village.
                </h1>
                <p className="text-base sm:text-lg text-muted-foreground leading-relaxed max-w-xl">
                  ParkWise replaces paper gate logbooks with live bay tracking, instant Guest
                  Reference Tickets, BCP Sticker discounts, VIP access control, and automated
                  Philippine Peso (₱) duration receipts.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button size="lg" onClick={() => navigate("/login")} className="gap-2">
                    Open Gate &amp; Driver Portal
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button size="lg" variant="outline" onClick={() => navigate("/signup")}>
                    Register Campus Vehicle
                  </Button>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-border text-sm">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-primary shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <dt className="font-semibold text-foreground">Campus Premises</dt>
                      <dd className="text-muted-foreground">
                        Lot 762, cor. Topaz &amp; Sapphire St., Millionaire&apos;s Village, Novaliches, QC
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Clock className="h-4 w-4 text-primary shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <dt className="font-semibold text-foreground">Gate Operating Hours</dt>
                      <dd className="text-muted-foreground">
                        Mon–Sat, 06:00 AM – 09:00 PM • 30 Dedicated Campus Bays
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-6">
                <figure className="rounded-xl overflow-hidden border border-border bg-muted shadow-lg">
                  <img
                    src="/images/bcp-mv-campus-hero.jpg"
                    alt="Aerial view of Bestlink College of the Philippines Millionaire's Village Campus building and courtyard in Novaliches, Quezon City"
                    className="w-full h-[280px] sm:h-[380px] lg:h-[430px] object-cover"
                    loading="eager"
                  />
                  <figcaption className="px-4 py-2.5 bg-card border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                    <span>Bestlink College of the Philippines — Millionaire&apos;s Village Campus</span>
                    <span className="font-data">Novaliches, QC</span>
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        {/* Allowed Campus Vehicle Classes & Transparent Rate Table */}
        <section className="py-14 lg:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                Allowed Campus Vehicles &amp; Parking Schedule
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                Rates are tailored for Millionaire&apos;s Village subdivision access: bicycles,
                commuter motorcycles, drop-off tricycles, private cars/SUVs, and authorized school
                service vans. Heavy highway cargo trucks are not permitted inside campus premises.
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-3.5 px-4 font-semibold">Vehicle Category</th>
                    <th className="py-3.5 px-4 font-semibold">Free Grace</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Base Rate</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Hourly After</th>
                    <th className="py-3.5 px-4 font-semibold text-right">Daily Cap</th>
                    <th className="py-3.5 px-4 font-semibold text-right">BCP Sticker</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {vehicleTypes.map((vt) => (
                    <tr key={vt.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-4 px-4">
                        <div className="font-semibold text-foreground">{vt.name}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">{vt.description}</div>
                      </td>
                      <td className="py-4 px-4 font-data text-foreground">
                        {vt.graceMinutes} mins
                      </td>
                      <td className="py-4 px-4 text-right font-data font-semibold text-foreground">
                        {formatPeso(vt.baseRate)}
                      </td>
                      <td className="py-4 px-4 text-right font-data text-foreground">
                        +{formatPeso(vt.hourlyRate)}/hr
                      </td>
                      <td className="py-4 px-4 text-right font-data text-foreground">
                        {formatPeso(vt.maxDaily)}
                      </td>
                      <td className="py-4 px-4 text-right font-data font-semibold text-emerald-800">
                        {vt.stickerDiscountPct === 100
                          ? "FREE"
                          : `${vt.stickerDiscountPct}% off`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Asymmetric Campus Gate Workflow Section (Non-Template Layout) */}
        <section className="py-14 lg:py-20 border-t border-border bg-card">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                Three Campus Entry Passes. One Unified Gate Desk.
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-[60ch]">
                Designed directly from Bestlink College&apos;s security gate procedure so attendants
                check vehicles in with auto-assigned bays and print itemized Philippine Peso
                receipts at exit — even during intermittent campus Wi-Fi.
              </p>
              <div className="pt-2">
                <Button variant="outline" onClick={() => navigate("/login")}>
                  Try Interactive Gate Demo
                </Button>
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-border rounded-xl border border-border bg-background">
              <div className="p-5 sm:p-6 flex items-start gap-4">
                <Ticket className="h-5 w-5 text-primary shrink-0 mt-1" aria-hidden="true" />
                <div className="space-y-1">
                  <h3 className="font-semibold text-foreground">
                    Guest &amp; Parent Visitors (Auto Reference Ticket)
                  </h3>
                  <p className="text-sm text-muted-foreground max-w-[62ch]">
                    Every walk-in visitor receives a unique{" "}
                    <span className="font-data text-foreground">BCP-YYYYMMDD-XXXX</span> ticket on
                    Time-In. Drop-offs exiting within the 15-minute grace window leave free of
                    charge; longer stays settle via Cash, GCash, or Maya with an official receipt.
                  </p>
                </div>
              </div>
              <div className="p-5 sm:p-6 flex items-start gap-4">
                <Check className="h-5 w-5 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                <div className="space-y-1">
                  <h3 className="font-semibold text-foreground">
                    Registered BCP Campus Sticker Holders
                  </h3>
                  <p className="text-sm text-muted-foreground max-w-[62ch]">
                    Students, faculty, and staff carrying an active{" "}
                    <span className="font-data text-foreground">BCP-MV-2026-XXXX</span> sticker get
                    priority sticker bays, automatic 50% discount on motor vehicles, and 100% free
                    bicycle/e-bike parking.
                  </p>
                </div>
              </div>
              <div className="p-5 sm:p-6 flex items-start gap-4">
                <ShieldCheck className="h-5 w-5 text-amber-700 shrink-0 mt-1" aria-hidden="true" />
                <div className="space-y-1">
                  <h3 className="font-semibold text-foreground">
                    VIP, Official Visitors &amp; PWD Priority Access
                  </h3>
                  <p className="text-sm text-muted-foreground max-w-[62ch]">
                    Dedicated VIP bays fronting the Millionaire&apos;s Village entrance and
                    ramp-adjacent PWD bays with fee-exempt executive tracking and automated
                    overstay monitoring.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Index;
