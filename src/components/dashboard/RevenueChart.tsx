import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Line, LineChart, XAxis, YAxis } from "recharts";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { startOfWeek, addDays, format } from "date-fns";

const fetchWeeklyRevenue = async () => {
  const startDate = startOfWeek(new Date());
  const weekData = [];

  for (let i = 0; i < 7; i++) {
    const currentDate = addDays(startDate, i);
    const nextDate = addDays(currentDate, 1);

    const { data } = await supabase
      .from('parking_history')
      .select('fee')
      .gte('exit_time', currentDate.toISOString())
      .lt('exit_time', nextDate.toISOString());

    const dailyRevenue = data?.reduce((sum, record) => sum + Number(record.fee), 0) || 0;

    weekData.push({
      date: format(currentDate, 'EEE'),
      revenue: dailyRevenue,
    });
  }

  return weekData;
};

export const RevenueChart = () => {
  const { data: revenueData, isLoading } = useQuery({
    queryKey: ['weekly-revenue'],
    queryFn: fetchWeeklyRevenue,
    refetchInterval: 300000, // Refresh every 5 minutes
  });

  if (isLoading) {
    return (
      <Card className="col-span-4">
        <CardHeader>
          <CardTitle>Weekly Revenue</CardTitle>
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
        <CardTitle>Weekly Revenue</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ChartContainer
            config={{
              revenue: {
                theme: {
                  light: "hsl(var(--primary))",
                  dark: "hsl(var(--primary))",
                },
              },
            }}
          >
            <LineChart data={revenueData} width={800} height={300} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <XAxis dataKey="date" />
              <YAxis />
              <ChartTooltip />
              <Line
                type="monotone"
                dataKey="revenue"
                strokeWidth={2}
                activeDot={{ r: 8 }}
              />
            </LineChart>
          </ChartContainer>
        </div>
      </CardContent>
    </Card>
  );
};