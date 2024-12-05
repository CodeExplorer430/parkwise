import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Line, LineChart, XAxis, YAxis } from "recharts";

const mockData = [
  { date: "Mon", revenue: 2400 },
  { date: "Tue", revenue: 1398 },
  { date: "Wed", revenue: 9800 },
  { date: "Thu", revenue: 3908 },
  { date: "Fri", revenue: 4800 },
  { date: "Sat", revenue: 3800 },
  { date: "Sun", revenue: 4300 },
];

export const RevenueChart = () => {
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
            <LineChart data={mockData} width={800} height={300} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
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