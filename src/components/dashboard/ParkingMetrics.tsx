import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { BarChart3, Car, Clock, CreditCard } from "lucide-react";
import { analyticsApi } from "@/lib/api";
import { formatPeso } from "@/lib/formatters";
import type { ReportPeriod } from "@/types/parking";

export const ParkingMetrics = ({ period = "weekly" }: { period?: ReportPeriod }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["analytics", period],
    queryFn: () => analyticsApi.get(period),
  });

  const kpis = data?.kpis;

  const metrics = [
    {
      title: "Active Parked",
      value: isLoading ? "..." : String(kpis?.activeVehicles ?? 0),
      subtitle: `${kpis?.availableSlots ?? 0} of ${kpis?.totalSlots ?? 0} bays open`,
      icon: Car,
    },
    {
      title: "Average Stay",
      value: isLoading ? "..." : `${kpis?.avgDurationHours ?? 0} hrs`,
      subtitle: `${kpis?.totalSessions ?? 0} total logged sessions`,
      icon: Clock,
    },
    {
      title: "Today's Collections",
      value: isLoading ? "..." : formatPeso(kpis?.todayRevenue ?? 0),
      subtitle: `${period} total: ${formatPeso(kpis?.periodRevenue ?? 0)}`,
      icon: CreditCard,
    },
    {
      title: "Campus Occupancy",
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
          <Card key={metric.title} className="p-5 border border-border bg-card">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  {metric.title}
                </p>
                <p className="text-2xl font-data font-bold text-foreground mt-1">{metric.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{metric.subtitle}</p>
              </div>
              <div className="p-2.5 rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
};
