import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { analyticsApi } from "@/lib/api";

const COLORS = ["#1e40af", "#059669", "#7c3aed"];

export const CustomerStats = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["analytics"],
    queryFn: () => analyticsApi.get(),
  });

  const distribution = data?.passDistribution ?? [];
  const hasEntries = distribution.some((d) => d.value > 0);

  return (
    <Card className="col-span-1 lg:col-span-4 border-slate-200 shadow-sm">
      <CardHeader>
        <CardTitle>Pass Category Breakdown</CardTitle>
        <CardDescription>Share of Guest, BCP Sticker, and VIP sessions</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[280px] w-full flex items-center justify-center">
          {isLoading ? (
            <span className="text-sm text-slate-500">Loading pass distribution...</span>
          ) : !hasEntries ? (
            <span className="text-sm text-slate-500">No recorded sessions yet.</span>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distribution}
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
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
