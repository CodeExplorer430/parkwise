import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { watchlistApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { playAlert } from "@/lib/sound";
import { ShieldAlert } from "lucide-react";

interface WatchlistAlertStripProps {
  plateNumber: string;
  overrideWatchlist: boolean;
  onOverrideChange: (checked: boolean) => void;
}

export const WatchlistAlertStrip = ({
  plateNumber,
  overrideWatchlist,
  onOverrideChange,
}: WatchlistAlertStripProps) => {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const normalized = plateNumber.trim().toUpperCase();
  const lastAlertedPlate = useRef<string>("");

  const { data } = useQuery({
    queryKey: ["watchlist-check", normalized],
    queryFn: () => watchlistApi.checkPlate(normalized),
    enabled: normalized.length >= 4,
    staleTime: 15_000,
  });

  const match = data?.match ?? null;

  useEffect(() => {
    if (match && lastAlertedPlate.current !== match.plateNumber) {
      lastAlertedPlate.current = match.plateNumber;
      playAlert();
    }
    if (!match) {
      onOverrideChange(false);
    }
  }, [match, onOverrideChange]);

  if (!match) return null;

  const isBlocked = match.severity === "blocked";

  return (
    <div
      role="alert"
      className={`rounded-lg border p-3 text-xs space-y-2 ${
        isBlocked
          ? "border-destructive bg-destructive/10 text-destructive"
          : "border-amber-500/50 bg-amber-500/10 text-amber-900 dark:text-amber-200"
      }`}
    >
      <div className="flex items-start gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-0.5">
          <div className="font-bold uppercase tracking-wide">
            Security Watchlist ({match.severity}) — {match.plateNumber}
          </div>
          <p>{match.reason}</p>
        </div>
      </div>

      {isBlocked && isAdmin && (
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-destructive/20">
          <Label htmlFor="wl-admin-override" className="text-xs font-semibold cursor-pointer">
            Admin Override: Authorize entry &amp; record in Audit Log
          </Label>
          <Switch
            id="wl-admin-override"
            checked={overrideWatchlist}
            onCheckedChange={onOverrideChange}
          />
        </div>
      )}
    </div>
  );
};
