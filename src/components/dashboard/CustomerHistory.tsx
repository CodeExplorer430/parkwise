import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type ParkingRecord = {
  id: string;
  vehiclePlate: string;
  slotId: string;
  entryTime: Date;
  exitTime?: Date;
  fee?: number;
};

const mockHistory: ParkingRecord[] = [
  {
    id: "1",
    vehiclePlate: "ABC-123",
    slotId: "slot-1",
    entryTime: new Date("2024-03-10T10:00:00"),
    exitTime: new Date("2024-03-10T12:30:00"),
    fee: 150,
  },
  {
    id: "2",
    vehiclePlate: "ABC-123",
    slotId: "slot-5",
    entryTime: new Date("2024-03-09T14:00:00"),
    exitTime: new Date("2024-03-09T16:00:00"),
    fee: 100,
  },
  {
    id: "3",
    vehiclePlate: "ABC-123",
    slotId: "slot-3",
    entryTime: new Date(),
  },
];

export const CustomerHistory = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Parking History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {mockHistory.map((record) => (
            <div
              key={record.id}
              className="p-4 border rounded-lg hover:bg-accent transition-colors"
            >
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h4 className="font-semibold">{record.vehiclePlate}</h4>
                  <p className="text-sm text-muted-foreground">
                    Slot: {record.slotId}
                  </p>
                </div>
                <Badge variant={record.exitTime ? "secondary" : "default"}>
                  {record.exitTime ? "Completed" : "Active"}
                </Badge>
              </div>
              <div className="text-sm text-muted-foreground">
                <p>
                  Entry: {record.entryTime.toLocaleString()}
                  {record.exitTime && (
                    <>
                      <br />
                      Exit: {record.exitTime.toLocaleString()}
                    </>
                  )}
                </p>
                {record.fee && <p className="mt-1">Fee: ₱{record.fee}</p>}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};