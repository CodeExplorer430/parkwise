export type UserRole = "admin" | "attendant" | "customer";
export type PassCategory = "guest" | "sticker" | "vip";
export type SlotZone = "2wheels" | "3_4wheels" | "6plus_wheels" | "vip" | "pwd";
export type SlotStatus = "available" | "occupied" | "reserved" | "maintenance";

export interface AuthUser {
  id: number;
  fullName: string;
  username: string;
  email: string;
  role: UserRole;
  phone: string;
  departmentOrCourse: string;
  address: string;
}

export interface VehicleType {
  id: string;
  name: string;
  description: string;
  maxHeight: number;
  maxLength: number;
  baseRate: number;
  hourlyRate: number;
  maxDaily: number;
  stickerDiscountPct: number;
}

export interface ParkingType {
  id: string;
  name: string;
  multiplier: number;
  description: string;
  availableFor: string[];
}

export interface FeeStructure {
  vehicleTypeId: string;
  vehicleTypeName: string;
  baseRate: number;
  hourlyRate: number;
  maxDaily: number;
  stickerDiscountPct: number;
}

export interface Vehicle {
  id: number;
  userId: number | null;
  plateNumber: string;
  vehicleTypeId: string;
  vehicleTypeName: string;
  brand: string;
  model: string;
  color: string;
  passCategory: PassCategory;
  stickerNumber: string | null;
  vipCode: string | null;
  ownerName: string;
  createdAt: string;
}

export interface ActiveSlotSession {
  id: number;
  referenceNumber: string;
  plateNumber: string;
  vehicleTypeId: string;
  vehicleTypeName: string;
  passCategory: PassCategory;
  stickerNumber: string | null;
  vipName: string | null;
  driverName: string;
  entryTime: string;
  durationMinutes: number;
  estimatedFee: number;
}

export interface ParkingSlot {
  id: number;
  slotCode: string;
  zone: SlotZone;
  parkingTypeId: string;
  parkingTypeName: string;
  multiplier: number;
  status: SlotStatus;
  activeSession: ActiveSlotSession | null;
}

export interface ParkingSession {
  id: number;
  referenceNumber: string;
  slotId: number;
  slotCode: string;
  zone: SlotZone;
  vehicleId: number | null;
  plateNumber: string;
  vehicleTypeId: string;
  vehicleTypeName: string;
  passCategory: PassCategory;
  stickerNumber: string | null;
  vipName: string | null;
  driverName: string;
  entryTime: string;
  exitTime: string | null;
  durationMinutes: number;
  amountDue: number;
  paymentStatus: "unpaid" | "paid" | "exempt";
  status: "parked" | "completed";
  notes: string;
}

export interface AnalyticsPayload {
  kpis: {
    activeVehicles: number;
    availableSlots: number;
    occupiedSlots: number;
    totalSlots: number;
    occupancyRate: number;
    todayRevenue: number;
    avgDurationHours: number;
    totalSessions: number;
  };
  weeklyRevenue: Array<{
    date: string;
    fullDate: string;
    revenue: number;
    sessions: number;
  }>;
  hourlyUsage: Array<{
    hour: string;
    usage: number;
  }>;
  passDistribution: Array<{
    name: string;
    key: PassCategory;
    value: number;
  }>;
}
