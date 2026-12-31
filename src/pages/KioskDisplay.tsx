import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { publicOccupancyApi } from "@/lib/api";
import { getZoneLabel } from "@/lib/formatters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Maximize2, RefreshCw } from "lucide-react";

const formatManilaClock = () =>
  new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    weekday: "short",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(new Date());

const KioskDisplay = () => {
  const [clock, setClock] = useState(formatManilaClock);

  const { data, isFetching, refetch } = useQuery({
    queryKey: ["public-occupancy"],
    queryFn: () => publicOccupancyApi.get(),
    refetchInterval: 15_000,
  });

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatManilaClock()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  const totals = data?.totals;
  const lowThreshold = data?.kioskLowThreshold ?? 5;

  return (
    <div className="min-h-dvh bg-[#0B2A5B] text-white flex flex-col">
      <header className="px-5 sm:px-8 py-4 border-b border-white/15 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src="/bcp-logo.png"
            alt="Bestlink College of the Philippines Seal"
            className="h-11 w-auto object-contain bg-white rounded-md p-1"
          />
          <div>
            <div className="text-xs uppercase tracking-widest text-[#F5C542] font-semibold">
              {data?.campus || "Bestlink College of the Philippines — Millionaire's Village Campus"}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              ParkWise Live Main Gate Occupancy Board
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="font-data text-lg sm:text-xl font-bold text-[#F5C542]">{clock}</div>
            <div className="text-xs text-white/80">Asia/Manila (PHT) • Auto-refresh 15s</div>
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Refresh occupancy now"
            className="bg-white/10 border-white/25 text-white hover:bg-white/20"
            onClick={() => void refetch()}
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Toggle fullscreen kiosk"
            className="bg-white/10 border-white/25 text-white hover:bg-white/20"
            onClick={toggleFullscreen}
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </header>

      <main className="flex-1 px-5 sm:px-8 py-6 max-w-7xl w-full mx-auto space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-emerald-600/20 border-emerald-400/40 text-white">
            <CardContent className="p-5">
              <div className="text-xs uppercase tracking-wider text-emerald-200">Open Bays Now</div>
              <div className="font-data text-5xl font-extrabold mt-1">
                {totals?.available ?? "—"}
              </div>
              <div className="text-xs text-white/75 mt-1">of {totals?.total ?? "—"} campus bays</div>
            </CardContent>
          </Card>
          <Card className="bg-white/10 border-white/20 text-white">
            <CardContent className="p-5">
              <div className="text-xs uppercase tracking-wider text-white/75">Occupied</div>
              <div className="font-data text-5xl font-extrabold mt-1">
                {totals?.occupied ?? "—"}
              </div>
              <div className="text-xs text-white/75 mt-1">Currently parked on campus</div>
            </CardContent>
          </Card>
          <Card className="bg-amber-500/20 border-amber-300/40 text-white">
            <CardContent className="p-5">
              <div className="text-xs uppercase tracking-wider text-amber-200">Reserved</div>
              <div className="font-data text-5xl font-extrabold mt-1">
                {totals?.reserved ?? "—"}
              </div>
              <div className="text-xs text-white/75 mt-1">VIP &amp; 30-min mobile holds</div>
            </CardContent>
          </Card>
          <Card className="bg-white/10 border-white/20 text-white">
            <CardContent className="p-5">
              <div className="text-xs uppercase tracking-wider text-white/75">Campus Lot Status</div>
              <div className="mt-2">
                <Badge
                  className={`text-lg px-4 py-1 font-bold ${
                    (totals?.available ?? 0) === 0
                      ? "bg-red-700 text-white"
                      : (totals?.available ?? 0) <= lowThreshold
                        ? "bg-amber-400 text-slate-950"
                        : "bg-emerald-400 text-slate-950"
                  }`}
                >
                  {(totals?.available ?? 0) === 0
                    ? "LOT FULL"
                    : (totals?.available ?? 0) <= lowThreshold
                      ? "LIMITED SPACES"
                      : "OPEN FOR ENTRY"}
                </Badge>
              </div>
              <div className="text-xs text-white/75 mt-2">Drop-off grace: 15–60 mins</div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(data?.zones ?? []).map((z) => {
            const state = z.available === 0 ? "FULL" : z.available <= 2 ? "LIMITED" : "OPEN";
            const badgeClass =
              state === "FULL"
                ? "bg-red-700 text-white"
                : state === "LIMITED"
                  ? "bg-amber-400 text-slate-950"
                  : "bg-emerald-400 text-slate-950";
            return (
              <Card key={z.zone} className="bg-white text-slate-950 border-0 shadow-md">
                <CardContent className="p-5 flex items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="text-sm font-bold text-[#0B2A5B] truncate">
                      {getZoneLabel(z.zone, z.zoneName)}
                    </div>
                    <div className="text-xs text-slate-600">
                      {z.occupied} parked • {z.reserved} reserved • {z.total} total
                    </div>
                    <Badge className={`text-xs font-bold mt-1 ${badgeClass}`}>{state}</Badge>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-data text-4xl font-extrabold text-[#0B2A5B]">
                      {z.available}
                    </div>
                    <div className="text-xs uppercase tracking-wider text-slate-600">Open</div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>

      <footer className="px-5 sm:px-8 py-3 border-t border-white/15 flex items-center justify-between text-xs text-white/75">
        <span>
          {data?.campusAddress || "Lot 762, Topaz & Sapphire St., Millionaire's Village, Novaliches, QC"}
        </span>
        <Link to="/" className="inline-flex items-center gap-1.5 text-white hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to ParkWise Portal
        </Link>
      </footer>
    </div>
  );
};

export default KioskDisplay;
