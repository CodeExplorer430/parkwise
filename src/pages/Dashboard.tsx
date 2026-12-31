import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { analyticsApi, sessionsApi, slotsApi } from "@/lib/api";
import { AppShell, type AppNavItem } from "@/components/layout/AppShell";
import { GateOperations } from "@/components/dashboard/GateOperations";
import { GateScannerDialog } from "@/components/dashboard/GateScannerDialog";
import { ParkingGrid } from "@/components/dashboard/ParkingGrid";
import { VehicleRegistration } from "@/components/dashboard/VehicleRegistration";
import { CustomerProfile } from "@/components/dashboard/CustomerProfile";
import { CustomerHistory } from "@/components/dashboard/CustomerHistory";
import { TypesManagement } from "@/components/dashboard/TypesManagement";
import { ParkingMetrics } from "@/components/dashboard/ParkingMetrics";
import { ActiveParkingBanner } from "@/components/dashboard/ActiveParkingBanner";
import { CarFront, Grid2X2, History, Receipt, ScanLine, UserCircle } from "lucide-react";

const VIEW_META: Record<string, { title: string; subtitle: string }> = {
  gate: {
    title: "Main Gate Desk",
    subtitle: "Split-pane check-in, auto bay assignment, QR/barcode scanning & exit settlement",
  },
  slots: {
    title: "Live Campus Bays",
    subtitle: "Real-time dynamic campus lot inventory across all active parking zones",
  },
  vehicles: {
    title: "Vehicle Registry & Digital Passes",
    subtitle: "Manage LTO plates, BCP stickers, scannable QR passes, and per-vehicle history",
  },
  history: {
    title: "Receipts & Session Log",
    subtitle: "Printable Official Campus Parking Receipts and historical gate records",
  },
  rates: {
    title: "Allowed Vehicles & Rate Schedule",
    subtitle: "Grace periods, hourly rates, daily caps, and bay multipliers",
  },
  profile: {
    title: "Account & Profile",
    subtitle: "Contact information, BSIT department/course details, and account settings",
  },
};

const Dashboard = () => {
  const { user } = useAuth();
  const isStaff = user?.role === "admin" || user?.role === "attendant";
  const [searchParams, setSearchParams] = useSearchParams();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [externalScan, setExternalScan] = useState<{ code: string; nonce: number } | null>(null);

  const defaultView = isStaff ? "gate" : "slots";
  const requestedView = searchParams.get("view") ?? defaultView;
  const activeView =
    !isStaff && requestedView === "gate"
      ? "slots"
      : requestedView in VIEW_META
        ? requestedView
        : defaultView;

  const { data: activeSessionsData } = useQuery({
    queryKey: ["sessions", "parked"],
    queryFn: () => sessionsApi.list({ status: "parked" }),
    enabled: isStaff,
  });

  const { data: slotsData } = useQuery({
    queryKey: ["slots", "all"],
    queryFn: () => slotsApi.list(),
  });

  useQuery({
    queryKey: ["analytics", "weekly"],
    queryFn: () => analyticsApi.get("weekly"),
    enabled: isStaff,
  });

  const openBays = (slotsData?.slots ?? []).filter((s) => s.status === "available").length;
  const parkedCount = activeSessionsData?.sessions.length ?? 0;

  const selectView = (viewId: string) => {
    setSearchParams({ view: viewId });
  };

  const handleScanOrLookup = (code: string) => {
    setExternalScan({ code, nonce: Date.now() });
    if (isStaff && activeView !== "gate") {
      setSearchParams({ view: "gate" });
    }
  };

  const navItems: AppNavItem[] = isStaff
    ? [
        { id: "gate", label: "Gate Desk", group: "Operations", icon: ScanLine, badge: parkedCount },
        { id: "slots", label: "Live Bays", group: "Operations", icon: Grid2X2, badge: openBays },
        { id: "vehicles", label: "Vehicles & Passes", group: "Campus Records", icon: CarFront },
        { id: "history", label: "Receipts & Log", group: "Campus Records", icon: History },
        { id: "rates", label: "Rates & Zones", group: "Reference", icon: Receipt },
        { id: "profile", label: "My Profile", group: "Reference", icon: UserCircle },
      ]
    : [
        { id: "slots", label: "Live Bays", group: "Campus Lot", icon: Grid2X2, badge: openBays },
        { id: "vehicles", label: "My Vehicles & Pass", group: "Driver Portal", icon: CarFront },
        { id: "history", label: "My Receipts", group: "Driver Portal", icon: History },
        { id: "rates", label: "Rates & Zones", group: "Information", icon: Receipt },
        { id: "profile", label: "My Profile", group: "Information", icon: UserCircle },
      ];

  const meta = VIEW_META[activeView] ?? VIEW_META[defaultView];

  return (
    <AppShell
      title={meta.title}
      subtitle={meta.subtitle}
      navItems={navItems}
      activeView={activeView}
      onSelectView={selectView}
      onOpenScanner={isStaff ? () => setScannerOpen(true) : undefined}
      onQuickLookup={isStaff ? handleScanOrLookup : undefined}
    >
      {!isStaff && <ActiveParkingBanner />}

      {isStaff && activeView === "gate" && <ParkingMetrics />}

      {isStaff && activeView === "gate" && (
        <GateOperations
          externalScan={externalScan}
          onOpenScanner={() => setScannerOpen(true)}
        />
      )}
      {activeView === "slots" && <ParkingGrid isStaff={isStaff} />}
      {activeView === "vehicles" && <VehicleRegistration isStaff={isStaff} />}
      {activeView === "history" && <CustomerHistory isStaff={isStaff} />}
      {activeView === "rates" && <TypesManagement />}
      {activeView === "profile" && <CustomerProfile />}

      {isStaff && (
        <GateScannerDialog
          open={scannerOpen}
          onOpenChange={setScannerOpen}
          onScan={handleScanOrLookup}
        />
      )}
    </AppShell>
  );
};

export default Dashboard;
