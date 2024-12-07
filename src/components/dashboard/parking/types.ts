export type ParkingSlot = {
  id: string;
  status: "available" | "occupied" | "reserved";
  type: "regular" | "vip" | "disabled";
  vehicleId?: string;
  entryTime?: Date;
  duration?: number;
};

export type Vehicle = {
  id: number;
  plate_number: string;
  type: "car" | "motorcycle" | "e-bike" | "truck";
  model: string;
  color: string;
};