import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { analyticsApi } from "@/lib/api";
import type { ReportPeriod } from "@/types/parking";

const COLORS = ["#0B2A5B", "#15803D", "#C88A1E"];

export const CustomerStats = ({ period = "weekly" }: { period?: ReportPeriod }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["analytics", period],
    queryFn: () => analyticsApi.get(period),
  });

  const distribution = data?.passDistribution ?? [];
  const hasEntries = distribution.some((d) => d.value > 0);

  return (
    <Card className="col-span-1 lg:col-span-4 border border-border bg-card">
      <CardHeader>
        <CardTitle>Campus Pass Breakdown</CardTitle>
        <CardDescription>Share of Guest, BCP Sticker, and VIP sessions</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[260px] w-full flex items-center justify-center">
          {isLoading ? (
            <span className="text-sm text-muted-foreground">Loading pass distribution...</span>
          ) : !hasEntries ? (
            <span className="text-sm text-muted-foreground">No recorded sessions yet.</span>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distribution}
                  cx="50%"
                  cy="50%"
                  outerRadius={88}
                  dataKey="value"
                  nameKey="name"
                >
                  {distribution.map((entry, index) => (
                    <Cell key={entry.key} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
