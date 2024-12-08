import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";

type ParkingRecord = {
  id: number;
  vehicle_id: number;
  slot_id: string;
  entry_time: string;
  exit_time: string;
  fee: number;
  vehicle: {
    plate_number: string;
    type: string;
  };
};

export const CustomerHistory = () => {
  const { data: parkingHistory, isLoading } = useQuery({
    queryKey: ['parking-history'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('parking_history')
        .select(`
          *,
          vehicle:vehicles(plate_number, type)
        `)
        .eq('user_id', user.id)
        .order('entry_time', { ascending: false });

      if (error) throw error;
      return data as ParkingRecord[];
    },
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Parking History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-20 animate-pulse bg-muted rounded-lg" />
            <div className="h-20 animate-pulse bg-muted rounded-lg" />
            <div className="h-20 animate-pulse bg-muted rounded-lg" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Parking History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {parkingHistory?.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No parking history found
            </p>
          ) : (
            parkingHistory?.map((record) => (
              <div
                key={record.id}
                className="p-4 border rounded-lg hover:bg-accent transition-colors"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-semibold">{record.vehicle.plate_number}</h4>
                    <p className="text-sm text-muted-foreground">
                      Slot: {record.slot_id} ({record.vehicle.type})
                    </p>
                  </div>
                  <Badge variant="secondary">Completed</Badge>
                </div>
                <div className="text-sm text-muted-foreground">
                  <p>
                    Entry: {new Date(record.entry_time).toLocaleString()}
                    <br />
                    Exit: {new Date(record.exit_time).toLocaleString()}
                  </p>
                  <p className="mt-1">Fee: ₱{record.fee}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
};