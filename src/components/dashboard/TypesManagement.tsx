import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { typesApi } from "@/lib/api";
import { formatPeso } from "@/lib/formatters";

export const TypesManagement = () => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["types"],
    queryFn: () => typesApi.list(),
  });

  if (isLoading) {
    return (
      <div className="p-6 text-center text-sm text-slate-500 border rounded-lg bg-white">
        Loading campus vehicle and bay classifications...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div role="alert" className="p-4 border border-red-200 bg-red-50 rounded-lg text-sm text-red-700">
        Unable to load vehicle and parking types from backend API.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle>Vehicle Wheel Categories</CardTitle>
          <CardDescription>BCP campus vehicle rates &amp; clearance limits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.vehicleTypes.map((type) => (
            <div key={type.id} className="p-3.5 border border-slate-200 rounded-lg space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">{type.name}</span>
                <Badge variant="secondary">{formatPeso(type.baseRate)} base</Badge>
              </div>
              <p className="text-xs text-slate-600">{type.description}</p>
              <div className="flex flex-wrap gap-3 text-xs text-slate-500 pt-1">
                <span>+{formatPeso(type.hourlyRate)}/hr</span>
                <span>Cap: {formatPeso(type.maxDaily)}/day</span>
                <span>Sticker: {type.stickerDiscountPct}% off</span>
                <span>
                  Max {type.maxHeight}m H × {type.maxLength}m L
                </span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle>Campus Parking Bay Types</CardTitle>
          <CardDescription>Multipliers and eligible vehicle classes per zone</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.parkingTypes.map((type) => (
            <div key={type.id} className="p-3.5 border border-slate-200 rounded-lg space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">{type.name}</span>
                <Badge
                  variant="outline"
                  className={cn(type.multiplier > 1 && "border-purple-200 bg-purple-50 text-purple-800")}
                >
                  {type.multiplier}x rate
                </Badge>
              </div>
              <p className="text-xs text-slate-600">{type.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {type.availableFor.map((vehicleType) => (
                  <Badge key={vehicleType} variant="secondary" className="text-xs">
                    {vehicleType}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
