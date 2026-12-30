import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AccessibilityMenu } from "@/components/layout/AccessibilityMenu";
import { NotificationBell } from "@/components/dashboard/NotificationBell";
import { HardwareTestDialog } from "@/components/dashboard/HardwareTestDialog";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { PwaInstallBanner } from "@/components/layout/PwaInstallBanner";
import { HelpDialog } from "@/components/layout/HelpDialog";
import { OnboardingTour } from "@/components/layout/OnboardingTour";
import { CommandPalette, type PaletteNavItem } from "@/components/layout/CommandPalette";
import { useAuth } from "@/lib/auth";
import { flushOfflineQueue, readOfflineQueue } from "@/lib/offlineQueue";
import { useToast } from "@/hooks/use-toast";
import type { LucideIcon } from "lucide-react";
import {
  Cpu,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Monitor,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  WifiOff,
} from "lucide-react";

export interface AppNavItem {
  id: string;
  label: string;
  group: string;
  icon: LucideIcon;
  badge?: string | number;
}

interface AppShellProps {
  title: string;
  subtitle?: string;
  navItems: AppNavItem[];
  activeView: string;
  onSelectView: (viewId: string) => void;
  onOpenScanner?: () => void;
  onQuickLookup?: (query: string) => void;
  headerActions?: ReactNode;
  children: ReactNode;
}

function getInitialSidebarOpen(): boolean {
  if (typeof window === "undefined") return true;
  // Auto-collapse to compact icon-rail on tablets (768px..1179px) for maximum canvas area
  return window.innerWidth >= 1180;
}

export const AppShell = ({
  title,
  subtitle,
  navItems,
  activeView,
  onSelectView,
  onOpenScanner,
  onQuickLookup,
  headerActions,
  children,
}: AppShellProps) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(getInitialSidebarOpen);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [hardwareOpen, setHardwareOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [replayTour, setReplayTour] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
  const [queuedCount, setQueuedCount] = useState(() => readOfflineQueue().length);
  const [isSyncing, setIsSyncing] = useState(false);

  const isStaff = user?.role === "admin" || user?.role === "attendant";

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768 && window.innerWidth < 1180) setSidebarOpen(false);
      else if (window.innerWidth >= 1180) setSidebarOpen(true);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const syncOfflineNow = async () => {
    if (!navigator.onLine) return;
    const pending = readOfflineQueue().length;
    if (pending === 0) return;
    setIsSyncing(true);
    try {
      const res = await flushOfflineQueue();
      setQueuedCount(res.remaining);
      if (res.synced > 0) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["slots"] }),
          queryClient.invalidateQueries({ queryKey: ["sessions"] }),
          queryClient.invalidateQueries({ queryKey: ["analytics"] }),
        ]);
        toast({
          title: "Offline queue synced",
          description: `${res.synced} queued check-in(s) saved to database.`,
        });
      }
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      void syncOfflineNow();
    };
    const onOffline = () => setIsOnline(false);
    const onQueueUpdate = () => setQueuedCount(readOfflineQueue().length);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("parkwise-queue-updated", onQueueUpdate);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("parkwise-queue-updated", onQueueUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groups = Array.from(new Set(navItems.map((i) => i.group)));
  const paletteItems: PaletteNavItem[] = navItems.map(({ id, label, group, icon }) => ({
    id,
    label,
    group,
    icon,
  }));

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <SidebarProvider
      open={sidebarOpen}
      onOpenChange={setSidebarOpen}
      className="h-dvh w-full overflow-hidden bg-background"
    >
      <Sidebar collapsible="icon" className="no-print border-r border-sidebar-border">
        <SidebarHeader className="h-14 border-b border-sidebar-border px-3 flex flex-row items-center gap-2.5">
          <img
            src="/bcp-logo.png"
            alt="Bestlink College of the Philippines Seal"
            className="h-8 w-auto object-contain shrink-0"
          />
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <span className="block text-sm font-bold leading-tight text-sidebar-foreground truncate">
              ParkWise
            </span>
            <span className="block text-[11px] text-muted-foreground truncate">
              BCP Millionaire&apos;s Village
            </span>
          </div>
        </SidebarHeader>

        <SidebarContent className="px-1.5 py-2">
          {groups.map((group) => (
            <SidebarGroup key={group} className="py-1.5">
              <SidebarGroupLabel className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItems
                    .filter((item) => item.group === group)
                    .map((item) => {
                      const Icon = item.icon;
                      const isActive = activeView === item.id;
                      return (
                        <SidebarMenuItem key={item.id}>
                          <SidebarMenuButton
                            isActive={isActive}
                            tooltip={item.label}
                            onClick={() => onSelectView(item.id)}
                            className={
                              isActive
                                ? "min-h-10 bg-sidebar-primary text-sidebar-primary-foreground font-semibold hover:bg-sidebar-primary hover:text-sidebar-primary-foreground"
                                : "min-h-10 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            }
                          >
                            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </SidebarMenuButton>
                          {item.badge !== undefined && (
                            <SidebarMenuBadge
                              className={
                                isActive
                                  ? "text-sidebar-primary-foreground font-data"
                                  : "font-data text-muted-foreground"
                              }
                            >
                              {item.badge}
                            </SidebarMenuBadge>
                          )}
                        </SidebarMenuItem>
                      );
                    })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}

          {isStaff && (
            <>
              <SidebarSeparator />
              <SidebarGroup className="py-1.5">
                <SidebarGroupLabel className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Workspaces
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {user?.role === "admin" && (
                      <>
                        <SidebarMenuItem>
                          <SidebarMenuButton isActive={location.pathname === "/admin"} tooltip="Admin Console" onClick={() => navigate("/admin")} className="min-h-9">
                            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Admin Console</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                          <SidebarMenuButton isActive={location.pathname === "/dashboard"} tooltip="Attendant Gate Portal" onClick={() => navigate("/dashboard")} className="min-h-9">
                            <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Gate Portal</span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      </>
                    )}
                    <SidebarMenuItem>
                      <SidebarMenuButton tooltip="Live Guardhouse Kiosk TV Display" onClick={() => window.open("/kiosk", "_blank", "noopener,noreferrer")} className="min-h-9">
                        <Monitor className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Kiosk Display</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </>
          )}
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-2.5">
          <div className="flex items-center gap-2.5 group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:gap-1.5">
            <UserAvatar fullName={user?.fullName} avatarUrl={user?.avatarUrl} size="sm" />
            <div className="min-w-0 flex-1 group-data-[collapsible=icon]:hidden">
              <div className="text-xs font-semibold text-sidebar-foreground truncate">{user?.fullName}</div>
              <div className="text-[11px] text-muted-foreground capitalize truncate">
                {user?.role} • {user?.username}
              </div>
            </div>
            <Button type="button" size="icon" variant="ghost" aria-label="Sign out" onClick={handleLogout} className="h-8 w-8 shrink-0">
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="flex flex-col h-dvh min-w-0 overflow-hidden bg-background">
        <header className="no-print h-14 shrink-0 border-b border-border bg-card px-3 sm:px-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <SidebarTrigger className="h-9 w-9 shrink-0" aria-label="Toggle sidebar navigation" />
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold leading-tight text-foreground truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden lg:block text-xs text-muted-foreground truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {headerActions}

            <Button type="button" variant="outline" size="sm" onClick={() => setPaletteOpen(true)} aria-label="Open command search (Ctrl+K)" className="h-9 gap-2 px-2.5 sm:px-3 text-muted-foreground">
              <Search className="h-4 w-4" aria-hidden="true" />
              <span className="hidden md:inline text-xs">Search / Jump</span>
              <kbd className="hidden lg:inline-flex items-center rounded border border-border bg-muted px-1.5 text-[10px] font-data text-muted-foreground">Ctrl K</kbd>
            </Button>

            {isStaff && onOpenScanner && (
              <Button type="button" variant="default" size="sm" onClick={onOpenScanner} className="h-9 gap-1.5 px-2.5 sm:px-3">
                <QrCode className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline text-xs">Scan</span>
              </Button>
            )}

            {isStaff && (
              <Button type="button" variant="outline" size="sm" aria-label="Hardware diagnostics and printer simulator" onClick={() => setHardwareOpen(true)} className="h-9 gap-1.5 px-2.5">
                <Cpu className="h-4 w-4" aria-hidden="true" />
                <span className="hidden xl:inline text-xs">Hardware</span>
              </Button>
            )}
            <Button type="button" variant="outline" size="icon" aria-label="Help and role walkthrough" onClick={() => setHelpOpen(true)} className="h-9 w-9">
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            </Button>

            {!isOnline && (
              <Badge variant="destructive" className="gap-1 h-7">
                <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Offline</span>
              </Badge>
            )}

            {queuedCount > 0 && isOnline && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={isSyncing}
                onClick={() => void syncOfflineNow()}
                className="h-9 gap-1.5"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span className="text-xs">Sync ({queuedCount})</span>
              </Button>
            )}

            <NotificationBell />
            <AccessibilityMenu />
          </div>
        </header>

        <main
          id="main-content"
          className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 lg:px-6 py-4 sm:py-5"
        >
          <div className="mx-auto max-w-[1440px] space-y-5">
            <PwaInstallBanner />
            {children}
          </div>
        </main>
      </SidebarInset>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        navItems={paletteItems}
        isStaff={isStaff}
        onSelectView={onSelectView}
        onSelectSessionLookup={onQuickLookup}
        onOpenScanner={onOpenScanner}
      />

      {isStaff && <HardwareTestDialog open={hardwareOpen} onOpenChange={setHardwareOpen} onOpenScanner={onOpenScanner} />}
      {user && (
        <>
          <HelpDialog open={helpOpen} onOpenChange={setHelpOpen} role={user.role} onReplayTour={() => setReplayTour(true)} />
          <OnboardingTour userId={user.id} role={user.role} fullName={user.fullName} forceOpen={replayTour} onForceOpenChange={setReplayTour} onNavigateView={onSelectView} />
        </>
      )}
    </SidebarProvider>
  );
};
