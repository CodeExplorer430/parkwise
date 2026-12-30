import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { BarChart3, Car, Clock, CreditCard } from "lucide-react";
import { analyticsApi } from "@/lib/api";
import { formatPeso } from "@/lib/formatters";

export const ParkingMetrics = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["analytics"],
    queryFn: () => analyticsApi.get(),
  });

  const kpis = data?.kpis;

  const metrics = [
    {
      title: "Active Parked Vehicles",
      value: isLoading ? "..." : String(kpis?.activeVehicles ?? 0),
      subtitle: `${kpis?.availableSlots ?? 0} of ${kpis?.totalSlots ?? 0} bays free`,
      icon: Car,
    },
    {
      title: "Average Stay",
      value: isLoading ? "..." : `${kpis?.avgDurationHours ?? 0} hrs`,
      subtitle: `${kpis?.totalSessions ?? 0} logged sessions`,
      icon: Clock,
    },
    {
      title: "Today's Collections",
      value: isLoading ? "..." : formatPeso(kpis?.todayRevenue ?? 0),
      subtitle: "Completed paid exits today",
      icon: CreditCard,
    },
    {
      title: "Bay Occupancy Rate",
      value: isLoading ? "..." : `${kpis?.occupancyRate ?? 0}%`,
      subtitle: `${kpis?.occupiedSlots ?? 0} bays currently occupied`,
      icon: BarChart3,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {metrics.map((metric) => {
        const Icon = metric.icon;
        return (
          <Card key={metric.title} className="p-5 border-slate-200 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-600 uppercase tracking-wide">
                  {metric.title}
                </p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{metric.value}</p>
                <p className="text-xs text-slate-500 mt-1">{metric.subtitle}</p>
              </div>
              <div className="p-3 rounded-full bg-blue-50 text-blue-800">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
};
