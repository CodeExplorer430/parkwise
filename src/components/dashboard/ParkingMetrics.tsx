import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart3, Car, Clock, CreditCard } from "lucide-react";
import { analyticsApi } from "@/lib/api";
import { formatPeso } from "@/lib/formatters";
import type { ReportPeriod } from "@/types/parking";

export const ParkingMetrics = ({ period = "weekly" }: { period?: ReportPeriod }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["analytics", period],
    queryFn: () => analyticsApi.get(period),
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-label="Loading metrics">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-4 border border-border bg-card space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-32" />
          </Card>
        ))}
      </div>
    );
  }

  const kpis = data?.kpis;

  const metrics = [
    {
      title: "Active Parked",
      value: String(kpis?.activeVehicles ?? 0),
      subtitle: `${kpis?.availableSlots ?? 0} of ${kpis?.totalSlots ?? 0} bays open`,
      icon: Car,
    },
    {
      title: "Average Stay",
      value: `${kpis?.avgDurationHours ?? 0} hrs`,
      subtitle: `${kpis?.totalSessions ?? 0} total sessions`,
      icon: Clock,
    },
    {
      title: "Today's Collections",
      value: formatPeso(kpis?.todayRevenue ?? 0),
      subtitle: `${period}: ${formatPeso(kpis?.periodRevenue ?? 0)}`,
      icon: CreditCard,
    },
    {
      title: "Campus Occupancy",
      value: `${kpis?.occupancyRate ?? 0}%`,
      subtitle: `${kpis?.occupiedSlots ?? 0} occupied bays`,
      icon: BarChart3,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {metrics.map((metric) => {
        const Icon = metric.icon;
        return (
          <Card key={metric.title} className="p-4 border border-border bg-card">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide truncate">
                  {metric.title}
                </p>
                <p className="text-xl sm:text-2xl font-data font-bold text-foreground mt-1">
                  {metric.value}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 truncate">{metric.subtitle}</p>
              </div>
              <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
};
