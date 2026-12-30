import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { analyticsApi } from "@/lib/api";

export const UsageStats = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["analytics"],
    queryFn: () => analyticsApi.get(),
  });

  const hourlyUsage = data?.hourlyUsage ?? [];

  return (
    <Card className="col-span-1 lg:col-span-4 border-slate-200 shadow-sm">
      <CardHeader>
        <CardTitle>Campus Gate Check-In Distribution</CardTitle>
        <CardDescription>Entry volume grouped by time-of-day window</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[280px] w-full">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-500">
              Loading check-in usage...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyUsage} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="hour" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="usage" name="Check-Ins" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
