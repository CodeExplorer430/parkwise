import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Pie, PieChart, Cell } from "recharts";

const mockData = [
  { name: "Regular", value: 60 },
  { name: "VIP", value: 25 },
  { name: "Disabled", value: 15 },
];

const COLORS = ["#0088FE", "#00C49F", "#FFBB28"];

export const CustomerStats = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Customer Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full flex items-center justify-center">
          <ChartContainer
            config={{
              value: {
                theme: {
                  light: "hsl(var(--primary))",
                  dark: "hsl(var(--primary))",
                },
              },
            }}
          >
            <PieChart width={280} height={280}>
              <Pie
                data={mockData}
                cx={140}
                cy={140}
                labelLine={false}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {mockData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <ChartTooltip />
            </PieChart>
          </ChartContainer>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-4 text-center">
          {mockData.map((item, index) => (
            <div key={item.name}>
              <div
                className="w-3 h-3 rounded-full mx-auto mb-1"
                style={{ backgroundColor: COLORS[index] }}
              />
              <div className="text-sm font-medium">{item.name}</div>
              <div className="text-sm text-muted-foreground">{item.value}%</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};