import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Bar, BarChart, XAxis, YAxis } from "recharts";

const mockData = [
  { hour: "00:00", usage: 30 },
  { hour: "04:00", usage: 15 },
  { hour: "08:00", usage: 85 },
  { hour: "12:00", usage: 95 },
  { hour: "16:00", usage: 90 },
  { hour: "20:00", usage: 60 },
];

export const UsageStats = () => {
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
            <BarChart data={mockData} width={800} height={300} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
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