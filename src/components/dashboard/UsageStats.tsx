import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { analyticsApi } from "@/lib/api";
import type { ReportPeriod } from "@/types/parking";

export const UsageStats = ({ period = "weekly" }: { period?: ReportPeriod }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["analytics", period],
    queryFn: () => analyticsApi.get(period),
  });

  const hourlyUsage = data?.hourlyUsage ?? [];

  return (
    <Card className="col-span-1 lg:col-span-4 border border-border bg-card">
      <CardHeader>
        <CardTitle>Gate Check-In Distribution</CardTitle>
        <CardDescription>Entry volume grouped by campus time window</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[260px] w-full">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              Loading check-in usage...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourlyUsage} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d5dce6" />
                <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="usage" name="Check-Ins" fill="#C88A1E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
