import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { startOfDay, addHours, format } from "date-fns";

const fetchHourlyUsage = async () => {
  const today = startOfDay(new Date());
  const hourlyData = [];

  for (let i = 0; i < 24; i += 4) {
    const startHour = addHours(today, i);
    const endHour = addHours(today, i + 4);

    const { data: activeVehicles } = await supabase
      .from('parking_slots')
      .select('id')
      .not('vehicle_id', 'is', null)
      .gte('entry_time', startHour.toISOString())
      .lt('entry_time', endHour.toISOString());

    hourlyData.push({
      hour: format(startHour, 'HH:mm'),
      usage: activeVehicles?.length || 0,
    });
  }

  return hourlyData;
};

export const UsageStats = () => {
  const { data: usageData, isLoading } = useQuery({
    queryKey: ['hourly-usage'],
    queryFn: fetchHourlyUsage,
    refetchInterval: 300000, // Refresh every 5 minutes
  });

  if (isLoading) {
    return (
      <Card className="col-span-4">
        <CardHeader>
          <CardTitle>Hourly Usage</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[300px] w-full flex items-center justify-center">
            <Skeleton className="h-[250px] w-[700px]" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="col-span-4">
      <CardHeader>
        <CardTitle>Hourly Usage</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ChartContainer
            config={{
              usage: {
                theme: {
                  light: "hsl(var(--primary))",
                  dark: "hsl(var(--primary))",
                },
              },
            }}
          >
            <BarChart data={usageData} width={800} height={300} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <XAxis dataKey="hour" />
              <YAxis />
              <ChartTooltip />
              <Bar dataKey="usage" fill="currentColor" />
            </BarChart>
          </ChartContainer>
        </div>
      </CardContent>
    </Card>
  );
};