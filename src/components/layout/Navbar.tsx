import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AccessibilityMenu } from "@/components/layout/AccessibilityMenu";
import { NotificationBell } from "@/components/dashboard/NotificationBell";
import { useAuth } from "@/lib/auth";
import { flushOfflineQueue, readOfflineQueue } from "@/lib/offlineQueue";
import { useToast } from "@/hooks/use-toast";
import { LayoutDashboard, LogOut, RefreshCw, ShieldCheck, WifiOff } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

export const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user, logout } = useAuth();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [queuedCount, setQueuedCount] = useState(() => readOfflineQueue().length);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const handleSync = async () => {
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
            description: `${res.synced} queued gate check-in(s) saved to database.`,
          });
        }
      } finally {
        setIsSyncing(false);
      }
    };

    const onOnline = () => {
      setIsOnline(true);
      void handleSync();
    };
    const onOffline = () => setIsOnline(false);
    const onStorage = () => setQueuedCount(readOfflineQueue().length);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    window.addEventListener("parkwise-queue-updated", onStorage);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("parkwise-queue-updated", onStorage);
    };
  }, [queryClient, toast]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="no-print sticky top-0 z-50 bg-card/95 backdrop-blur-sm border-b border-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(user?.role === "admin" ? "/admin" : "/dashboard")}
          className="flex items-center gap-2.5 text-left rounded-md py-1"
        >
          <img
            src="/bcp-logo.png"
            alt="Bestlink College of the Philippines Logo"
            className="h-9 w-auto object-contain"
          />
          <div className="hidden sm:block">
            <span className="block text-base font-bold leading-none text-foreground">ParkWise</span>
            <span className="block text-xs text-muted-foreground mt-0.5">
              BCP Millionaire&apos;s Village Campus
            </span>
          </div>
        </button>

        <nav aria-label="Workspace navigation" className="flex items-center gap-2">
          {!isOnline && (
            <Badge variant="destructive" className="gap-1">
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              Offline
            </Badge>
          )}
          {queuedCount > 0 && isOnline && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={isSyncing}
              onClick={async () => {
                setIsSyncing(true);
                const res = await flushOfflineQueue();
                setQueuedCount(res.remaining);
                setIsSyncing(false);
                if (res.synced > 0) {
                  await queryClient.invalidateQueries();
                }
              }}
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1" aria-hidden="true" />
              Sync ({queuedCount})
            </Button>
          )}

          <Button
            variant={location.pathname === "/dashboard" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => navigate("/dashboard")}
          >
            <LayoutDashboard className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Portal
          </Button>
          {user?.role === "admin" && (
            <Button
              variant={location.pathname === "/admin" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => navigate("/admin")}
            >
              <ShieldCheck className="w-4 h-4 mr-1.5" aria-hidden="true" />
              Admin
            </Button>
          )}

          <NotificationBell />
          <AccessibilityMenu />

          {user && (
            <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-border">
              <span className="text-sm font-medium text-foreground">{user.fullName}</span>
              <Badge variant="outline" className="capitalize">
                {user.role}
              </Badge>
            </div>
          )}

          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4 sm:mr-1.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sign Out</span>
          </Button>
        </nav>
      </div>
    </header>
  );
};
