import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { analyticsApi } from "@/lib/api";
import { formatPeso } from "@/lib/formatters";
import type { ReportPeriod } from "@/types/parking";

export const RevenueChart = ({ period = "weekly" }: { period?: ReportPeriod }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["analytics", period],
    queryFn: () => analyticsApi.get(period),
  });

  const series = data?.weeklyRevenue ?? [];

  return (
    <Card className="col-span-1 lg:col-span-4 border border-border bg-card">
      <CardHeader>
        <CardTitle className="capitalize">{period} Campus Revenue (₱)</CardTitle>
        <CardDescription>Completed parking fee collections over selected period</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[260px] w-full">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              Loading revenue series...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d5dce6" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value: number) => [formatPeso(value), "Revenue"]} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#0B2A5B"
                  strokeWidth={2.5}
                  dot={{ r: 3.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
