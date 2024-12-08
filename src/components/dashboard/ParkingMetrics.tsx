import { Card } from "@/components/ui/card";
import { BarChart, Clock, Car, CreditCard } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

const fetchMetrics = async () => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Get total active vehicles
  const { data: activeVehicles } = await supabase
    .from('parking_slots')
    .select('id')
    .not('vehicle_id', 'is', null);

  // Get average duration from parking history
  const { data: parkingHistory } = await supabase
    .from('parking_history')
    .select('entry_time, exit_time');

  // Get today's revenue
  const { data: todayRevenue } = await supabase
    .from('parking_history')
    .select('fee')
    .gte('exit_time', startOfDay.toISOString());

  // Calculate occupancy rate
  const { data: totalSlots } = await supabase
    .from('parking_slots')
    .select('id');

  // Calculate metrics
  const totalVehicles = activeVehicles?.length || 0;
  
  let avgDuration = 0;
  if (parkingHistory && parkingHistory.length > 0) {
    const durations = parkingHistory.map(record => {
      const entry = new Date(record.entry_time);
      const exit = new Date(record.exit_time);
      return (exit.getTime() - entry.getTime()) / (1000 * 60 * 60); // hours
    });
    avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
  }

  const revenue = todayRevenue?.reduce((sum, record) => sum + Number(record.fee), 0) || 0;
  const occupancyRate = totalSlots?.length ? (totalVehicles / totalSlots.length) * 100 : 0;

  return {
    totalVehicles,
    avgDuration,
    revenue,
    occupancyRate,
  };
};

export const ParkingMetrics = () => {
  const { data: metrics, isLoading } = useQuery({
    queryKey: ['parking-metrics'],
    queryFn: fetchMetrics,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="p-6">
            <Skeleton className="h-4 w-24 mb-4" />
            <Skeleton className="h-8 w-16 mb-4" />
            <Skeleton className="h-4 w-32" />
          </Card>
        ))}
      </div>
    );
  }

  const metricsData = [
    {
      title: "Total Vehicles",
      value: metrics?.totalVehicles.toString() || "0",
      change: "+2.5%",
      icon: Car,
    },
    {
      title: "Average Duration",
      value: `${metrics?.avgDuration.toFixed(1) || "0"} hrs`,
      change: "-0.3%",
      icon: Clock,
    },
    {
      title: "Today's Revenue",
      value: `₱${metrics?.revenue.toFixed(2) || "0"}`,
      change: "+18.2%",
      icon: CreditCard,
    },
    {
      title: "Occupancy Rate",
      value: `${metrics?.occupancyRate.toFixed(1) || "0"}%`,
      change: "+5.2%",
      icon: BarChart,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {metricsData.map((metric) => (
        <Card key={metric.title} className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {metric.title}
              </p>
              <p className="text-2xl font-bold">{metric.value}</p>
            </div>
            <div className="rounded-full p-3 bg-primary/10">
              <metric.icon className="h-6 w-6 text-primary" />
            </div>
          </div>
          <div className="mt-4">
            <span
              className={`text-sm font-medium ${
                metric.change.startsWith("+")
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {metric.change}
            </span>
            <span className="text-sm text-muted-foreground ml-2">
              from last week
            </span>
          </div>
        </Card>
      ))}
    </div>
  );
};