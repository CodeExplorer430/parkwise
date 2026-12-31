export type UserRole = "admin" | "attendant" | "customer";
export type PassCategory = "guest" | "sticker" | "vip";
export type PaymentMethod = "cash" | "gcash" | "maya" | "exempt";
export type SlotZone = string;

export interface ParkingZone {
  id: string;
  name: string;
  description: string;
  colorHex: string;
  allowedVehicleTypes: string[];
  vipOnly: boolean;
  sortOrder: number;
  totalBays?: number;
  availableBays?: number;
  occupiedBays?: number;
}

export interface CampusSettings {
  campusName: string;
  campusAddress: string;
  defaultHoldMinutes: number;
  lostTicketFee: number;
  kioskLowThreshold: number;
  barrierWebhookUrl?: string;
  integrations?: {
    mailerMode: "resend" | "php_mail" | "simulated";
    paymentWebhookConfigured: boolean;
    barrierWebhookConfigured: boolean;
  };
}
export type SlotStatus = "available" | "occupied" | "reserved" | "maintenance";
export type ReportPeriod = "daily" | "weekly" | "monthly";

export interface AuthUser {
  id: number;
  fullName: string;
  username: string;
  email: string;
  role: UserRole;
  phone: string;
  departmentOrCourse: string;
  address: string;
  avatarUrl?: string | null;
}

export interface CustomerSummary extends AuthUser {
  vehicleCount: number;
  sessionCount: number;
  totalSpent: number;
  createdAt: string;
}

export interface VehicleType {
  id: string;
  name: string;
  description: string;
  maxHeight: number;
  maxLength: number;
  graceMinutes: number;
  overstayThresholdMinutes: number;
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
  graceMinutes: number;
  overstayThresholdMinutes: number;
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
  ownerAvatarUrl?: string | null;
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
  isOverstay: boolean;
  overstayThresholdMinutes: number;
}

export interface ActiveBayReservation {
  id: number;
  reservationCode: string;
  userId: number;
  userName: string;
  plateNumber: string;
  expiresAt: string;
  remainingMinutes: number;
}

export interface BayReservation extends ActiveBayReservation {
  slotId: number;
  slotCode: string;
  zone: SlotZone;
  vehicleId: number | null;
  status: "active" | "fulfilled" | "cancelled" | "expired";
  createdAt: string;
}

export interface ParkingSlot {
  id: number;
  slotCode: string;
  zone: SlotZone;
  zoneName?: string;
  zoneVipOnly?: boolean;
  parkingTypeId: string;
  parkingTypeName: string;
  multiplier: number;
  floorLevel?: string;
  notes?: string;
  sortOrder?: number;
  status: SlotStatus;
  activeSession: ActiveSlotSession | null;
  activeReservation?: ActiveBayReservation | null;
}

export interface ParkingSession {
  id: number;
  referenceNumber: string;
  receiptNumber: string | null;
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
  graceMinutes: number;
  isOverstay: boolean;
  amountDue: number;
  manualAdjustment: number;
  adjustmentReason: string;
  paymentMethod: PaymentMethod;
  paymentStatus: "unpaid" | "paid" | "exempt";
  status: "parked" | "completed";
  notes: string;
}

export interface NotificationItem {
  id: string;
  type: "overstay" | "capacity" | "entry" | "exit";
  severity: "high" | "medium" | "info";
  title: string;
  message: string;
  timestamp: string;
  referenceNumber: string | null;
}

export interface NotificationsPayload {
  unreadCount: number;
  alerts: NotificationItem[];
  recentActivity: NotificationItem[];
}

export interface AnalyticsPayload {
  period: ReportPeriod;
  kpis: {
    activeVehicles: number;
    availableSlots: number;
    occupiedSlots: number;
    totalSlots: number;
    occupancyRate: number;
    todayRevenue: number;
    periodRevenue: number;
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
  zoneOccupancy: Array<{
    zone: SlotZone;
    total: number;
    occupied: number;
    available: number;
    occupancyRate: number;
  }>;
  topBays: Array<{
    slotCode: string;
    sessions: number;
  }>;
  paymentBreakdown?: {
    cash: number;
    gcash: number;
    maya: number;
    exemptCount: number;
    adjustmentsTotal: number;
    completedCount: number;
  };
}

export type WatchlistSeverity = "notice" | "warning" | "blocked";

export interface WatchlistEntry {
  id: number;
  plateNumber: string;
  severity: WatchlistSeverity;
  reason: string;
  active: boolean;
  createdBy: number | null;
  createdByName: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: number;
  actorUserId: number | null;
  actorName: string;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface PublicOccupancyPayload {
  campus: string;
  campusAddress?: string;
  kioskLowThreshold?: number;
  timestamp: string;
  timezone: string;
  totals: {
    available: number;
    occupied: number;
    reserved: number;
    maintenance: number;
    total: number;
  };
  zones: Array<{
    zone: SlotZone;
    zoneName?: string;
    colorHex?: string;
    vipOnly?: boolean;
    available: number;
    occupied: number;
    reserved: number;
    maintenance: number;
    total: number;
  }>;
}
