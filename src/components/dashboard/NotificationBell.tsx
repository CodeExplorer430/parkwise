import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { notificationsApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { AlertTriangle, Bell, Clock, LogIn, LogOut } from "lucide-react";

export const NotificationBell = () => {
  const { user } = useAuth();
  const isStaff = user?.role === "admin" || user?.role === "attendant";
  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsApi.get(),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });

  const unreadCount = data?.unreadCount ?? 0;
  const alerts = data?.alerts ?? [];
  const activity = data?.recentActivity ?? [];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={`Notifications (${unreadCount} active alerts)`}
          className="relative"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="ml-1.5 inline-flex items-center justify-center rounded-full bg-destructive px-1.5 py-0.5 text-[11px] font-bold text-destructive-foreground font-data">
              {unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 sm:w-96 p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/40 flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            {isStaff ? "Campus Alerts & Activity" : "My Parking Alerts"}
          </h2>
          <Badge variant={unreadCount > 0 ? "destructive" : "secondary"}>
            {unreadCount} alert{unreadCount === 1 ? "" : "s"}
          </Badge>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-border">
          {alerts.length > 0 ? (
            alerts.map((alert) => (
              <div key={alert.id} className="p-3.5 bg-amber-50/70 space-y-1">
                <div className="flex items-start gap-2">
                  <AlertTriangle
                    className="h-4 w-4 text-amber-800 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-amber-950">{alert.title}</div>
                    <p className="text-xs text-amber-900">{alert.message}</p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-3.5 text-xs text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4" aria-hidden="true" />
              No active overstay or capacity warnings.
            </div>
          )}

          {activity.length > 0 && (
            <div className="p-3 space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Recent Gate Feed
              </div>
              {activity.map((item) => (
                <div key={item.id} className="flex items-start gap-2 text-xs">
                  {item.type === "entry" ? (
                    <LogIn className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <div className="font-medium text-foreground truncate">{item.title}</div>
                    <div className="text-muted-foreground">{item.message}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
