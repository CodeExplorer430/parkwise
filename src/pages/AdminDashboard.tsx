import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AppShell, type AppNavItem } from "@/components/layout/AppShell";
import { ParkingMetrics } from "@/components/dashboard/ParkingMetrics";
import { ReportsExportPanel } from "@/components/dashboard/ReportsExportPanel";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { UsageStats } from "@/components/dashboard/UsageStats";
import { CustomerStats } from "@/components/dashboard/CustomerStats";
import { AdminFeeManagement } from "@/components/dashboard/AdminFeeManagement";
import { TypesManagement } from "@/components/dashboard/TypesManagement";
import { ParkingGrid } from "@/components/dashboard/ParkingGrid";
import { GateOperations } from "@/components/dashboard/GateOperations";
import { GateScannerDialog } from "@/components/dashboard/GateScannerDialog";
import { CustomerHistory } from "@/components/dashboard/CustomerHistory";
import { CustomerManagement } from "@/components/dashboard/CustomerManagement";
import { VehicleRegistration } from "@/components/dashboard/VehicleRegistration";
import { WatchlistManager } from "@/components/dashboard/WatchlistManager";
import { AuditLogPanel } from "@/components/dashboard/AuditLogPanel";
import { CustomerProfile } from "@/components/dashboard/CustomerProfile";
import { analyticsApi, sessionsApi, slotsApi } from "@/lib/api";
import type { ReportPeriod } from "@/types/parking";
import {
  BarChart3,
  CarFront,
  Grid2X2,
  History,
  ScanLine,
  ShieldAlert,
  SlidersHorizontal,
  UserCircle,
  Users,
} from "lucide-react";

const ADMIN_VIEWS: Record<string, { title: string; subtitle: string }> = {
  analytics: {
    title: "Executive Analytics & Cash Reconciliation",
    subtitle: "Daily/Weekly/Monthly collections, tender reconciliation, occupancy & tariff controls",
  },
  gate: {
    title: "Main Gate Desk",
    subtitle: "Split-pane check-in, auto bay assignment, QR/barcode scanner & exit receipts",
  },
  slots: {
    title: "Live Campus Bays",
    subtitle: "Dynamic bay inventory, bulk row generator, status overrides & zone administration",
  },
  vehicles: {
    title: "Campus Vehicle Registry",
    subtitle: "All registered student, faculty & VIP vehicles with scannable digital passes",
  },
  types: {
    title: "Zones, Types & Campus Settings",
    subtitle: "Configure dynamic parking zones, allowed vehicle classes, bay multipliers & operational policies",
  },
  customers: {
    title: "Users & Staff Directory",
    subtitle: "Manage campus drivers, gate attendants, and admin accounts",
  },
  history: {
    title: "Master Receipts & Session Ledger",
    subtitle: "Audit completed transactions, manual adjustments & official receipt records",
  },
  watchlist: {
    title: "Campus Security Plate Watchlist",
    subtitle: "Flagged, warning, and blocked vehicle alerts for main gate enforcement",
  },
  profile: {
    title: "Account & Profile",
    subtitle: "Profile photo, contact details, and password security settings",
  },
};

const AdminDashboard = () => {
  const [period, setPeriod] = useState<ReportPeriod>("weekly");
  const [searchParams, setSearchParams] = useSearchParams();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [externalScan, setExternalScan] = useState<{ code: string; nonce: number } | null>(null);

  const requestedView = searchParams.get("view") ?? "analytics";
  const activeView = requestedView in ADMIN_VIEWS ? requestedView : "analytics";

  const { data: analytics } = useQuery({
    queryKey: ["analytics", period],
    queryFn: () => analyticsApi.get(period),
  });

  const { data: activeSessionsData } = useQuery({
    queryKey: ["sessions", "parked"],
    queryFn: () => sessionsApi.list({ status: "parked" }),
  });

  const { data: slotsData } = useQuery({
    queryKey: ["slots", "all"],
    queryFn: () => slotsApi.list(),
  });

  const openBays = (slotsData?.slots ?? []).filter((s) => s.status === "available").length;
  const parkedCount = activeSessionsData?.sessions.length ?? 0;

  const selectView = (viewId: string) => {
    setSearchParams({ view: viewId });
  };

  const handleScanOrLookup = (code: string) => {
    setExternalScan({ code, nonce: Date.now() });
    if (activeView !== "gate") {
      setSearchParams({ view: "gate" });
    }
  };

  const navItems: AppNavItem[] = [
    { id: "analytics", label: "Reports & Cash", group: "Overview", icon: BarChart3 },
    { id: "gate", label: "Gate Desk", group: "Operations", icon: ScanLine, badge: parkedCount },
    { id: "slots", label: "Live Bays", group: "Operations", icon: Grid2X2, badge: openBays },
    { id: "vehicles", label: "Vehicles & Passes", group: "Registry", icon: CarFront },
    { id: "history", label: "Receipt Ledger", group: "Registry", icon: History },
    { id: "types", label: "Types & Rates", group: "Administration", icon: SlidersHorizontal },
    { id: "customers", label: "Users & Staff", group: "Administration", icon: Users },
    { id: "watchlist", label: "Security Watchlist", group: "Administration", icon: ShieldAlert },
    { id: "profile", label: "My Profile", group: "Administration", icon: UserCircle },
  ];

  const meta = ADMIN_VIEWS[activeView] ?? ADMIN_VIEWS.analytics;

  return (
    <AppShell
      title={meta.title}
      subtitle={meta.subtitle}
      navItems={navItems}
      activeView={activeView}
      onSelectView={selectView}
      onOpenScanner={() => setScannerOpen(true)}
      onQuickLookup={handleScanOrLookup}
    >
      {activeView === "analytics" && (
        <div className="space-y-5">
          <ParkingMetrics period={period} />
          <ReportsExportPanel period={period} onPeriodChange={setPeriod} analytics={analytics} />
          <div className="grid grid-cols-1 xl:grid-cols-8 gap-5">
            <RevenueChart period={period} />
            <UsageStats period={period} />
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-8 gap-5">
            <CustomerStats period={period} />
            <div className="col-span-1 xl:col-span-4">
              <AdminFeeManagement />
            </div>
          </div>
          <AuditLogPanel />
        </div>
      )}

      {activeView === "gate" && (
        <GateOperations
          externalScan={externalScan}
          onOpenScanner={() => setScannerOpen(true)}
        />
      )}
      {activeView === "slots" && <ParkingGrid isStaff={true} />}
      {activeView === "vehicles" && <VehicleRegistration isStaff={true} />}
      {activeView === "types" && <TypesManagement />}
      {activeView === "customers" && <CustomerManagement />}
      {activeView === "history" && <CustomerHistory isStaff={true} />}
      {activeView === "watchlist" && <WatchlistManager />}
      {activeView === "profile" && <CustomerProfile />}

      <GateScannerDialog
        open={scannerOpen}
        onOpenChange={setScannerOpen}
        onScan={handleScanOrLookup}
      />
    </AppShell>
  );
};

export default AdminDashboard;
