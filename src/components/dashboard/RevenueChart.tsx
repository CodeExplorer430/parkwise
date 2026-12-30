import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { analyticsApi } from "@/lib/api";
import { formatPeso } from "@/lib/formatters";

export const RevenueChart = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["analytics"],
    queryFn: () => analyticsApi.get(),
  });

  const weeklyRevenue = data?.weeklyRevenue ?? [];

  return (
    <Card className="col-span-1 lg:col-span-4 border-slate-200 shadow-sm">
      <CardHeader>
        <CardTitle>7-Day Campus Revenue (₱)</CardTitle>
        <CardDescription>Daily completed parking fee collections</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[280px] w-full">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-500">
              Loading revenue series...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyRevenue} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value: number) => [formatPeso(value), "Revenue"]} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#1e40af"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
