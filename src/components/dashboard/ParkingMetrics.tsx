import { Card } from "@/components/ui/card";
import { BarChart, Clock, Car, CreditCard } from "lucide-react";

const metrics = [
  {
    title: "Total Vehicles",
    value: "45",
    change: "+2.5%",
    icon: Car,
  },
  {
    title: "Average Duration",
    value: "2.5 hrs",
    change: "-0.3%",
    icon: Clock,
  },
  {
    title: "Today's Revenue",
    value: "₱15,234",
    change: "+18.2%",
    icon: CreditCard,
  },
  {
    title: "Occupancy Rate",
    value: "75%",
    change: "+5.2%",
    icon: BarChart,
  },
];

export const ParkingMetrics = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {metrics.map((metric) => (
        <Card key={metric.title} className="p-6 bg-card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                {metric.title}
              </p>
              <p className="text-2xl font-bold">{metric.value}</p>
            </div>
            <div className="rounded-full p-3 bg-primary/10">
              <metric.icon className="h-6 w-6 text-primary" />
            </div>
          </div>
          <div className="mt-4">
            <span
              className={`text-sm font-medium ${
                metric.change.startsWith("+")
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {metric.change}
            </span>
            <span className="text-sm text-muted-foreground ml-2">
              from last week
            </span>
          </div>
        </Card>
      ))}
    </div>
  );
};