import type {
  AnalyticsPayload,
  AuditLogEntry,
  AuthUser,
  BayReservation,
  CustomerSummary,
  FeeStructure,
  NotificationsPayload,
  ParkingSession,
  ParkingSlot,
  ParkingType,
  PassCategory,
  PaymentMethod,
  PublicOccupancyPayload,
  ReportPeriod,
  SlotStatus,
  SlotZone,
  UserRole,
  Vehicle,
  VehicleType,
  WatchlistEntry,
  WatchlistSeverity,
} from "@/types/parking";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = "API_ERROR") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
    ...init,
  });

  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  if (text.trim() !== "") {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new ApiError(
        `Unexpected response from backend (${response.status}). Ensure PHP API server is running.`,
        response.status,
        "INVALID_RESPONSE"
      );
    }
  }

  if (!response.ok) {
    throw new ApiError(
      String(parsed.error || `Request failed with status ${response.status}`),
      response.status,
      String(parsed.code || "API_ERROR")
    );
  }

  return parsed as T;
}

export const authApi = {
  me: () => apiFetch<{ user: AuthUser | null }>("/auth/me.php"),
  login: (identifier: string, password: string) =>
    apiFetch<{ message: string; user: AuthUser }>("/auth/login.php", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    }),
  signup: (payload: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
    phone?: string;
    departmentOrCourse?: string;
  }) =>
    apiFetch<{ message: string; user: AuthUser }>("/auth/signup.php", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () => apiFetch<{ message: string }>("/auth/logout.php", { method: "POST" }),
  updateProfile: (payload: {
    fullName: string;
    phone: string;
    departmentOrCourse: string;
    address: string;
    avatarUrl?: string | null;
  }) =>
    apiFetch<{ message: string; user: AuthUser }>("/auth/me.php", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    apiFetch<{ message: string }>("/auth/change_password.php", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteAccount: (password: string) =>
    apiFetch<{ message: string }>("/auth/me.php", {
      method: "DELETE",
      body: JSON.stringify({ password }),
    }),
  forgotPassword: (email: string) =>
    apiFetch<{ message: string; expiresAt?: string; localResetCode?: string }>(
      "/auth/forgot_password.php",
      {
        method: "POST",
        body: JSON.stringify({ email }),
      }
    ),
  resetPassword: (payload: {
    email: string;
    code: string;
    newPassword: string;
    confirmPassword: string;
  }) =>
    apiFetch<{ message: string }>("/auth/reset_password.php", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const customersApi = {
  list: () => apiFetch<{ customers: CustomerSummary[] }>("/customers.php"),
  create: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
    phone?: string;
    departmentOrCourse?: string;
    address?: string;
  }) =>
    apiFetch<{ message: string; id: number }>("/customers.php", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (payload: {
    id: number;
    fullName: string;
    role: UserRole;
    phone: string;
    departmentOrCourse: string;
    address: string;
    newPassword?: string;
  }) =>
    apiFetch<{ message: string }>("/customers.php", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    apiFetch<{ message: string }>(`/customers.php?id=${encodeURIComponent(String(id))}`, {
      method: "DELETE",
    }),
};

export const vehiclesApi = {
  list: (userId?: number) =>
    apiFetch<{ vehicles: Vehicle[] }>(
      userId ? `/vehicles.php?userId=${encodeURIComponent(String(userId))}` : "/vehicles.php"
    ),
  create: (payload: {
    plateNumber: string;
    vehicleTypeId: string;
    brand: string;
    model: string;
    color: string;
    passCategory: PassCategory;
    stickerNumber?: string;
    vipCode?: string;
    ownerName?: string;
  }) =>
    apiFetch<{ message: string; vehicle: Vehicle }>("/vehicles.php", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (payload: {
    id: number;
    plateNumber: string;
    vehicleTypeId: string;
    brand: string;
    model: string;
    color: string;
    passCategory: PassCategory;
    stickerNumber?: string;
    ownerName?: string;
  }) =>
    apiFetch<{ message: string; vehicle: Vehicle }>("/vehicles.php", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    apiFetch<{ message: string }>(`/vehicles.php?id=${encodeURIComponent(String(id))}`, {
      method: "DELETE",
    }),
};

export const slotsApi = {
  list: (zone?: SlotZone) =>
    apiFetch<{ slots: ParkingSlot[] }>(zone ? `/slots.php?zone=${encodeURIComponent(zone)}` : "/slots.php"),
  create: (payload: { slotCode: string; zone: SlotZone; parkingTypeId: string }) =>
    apiFetch<{ message: string; id: number }>("/slots.php", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateStatus: (id: number, status: Exclude<SlotStatus, "occupied">) =>
    apiFetch<{ message: string }>("/slots.php", {
      method: "PUT",
      body: JSON.stringify({ id, status }),
    }),
};

export const sessionsApi = {
  list: (params?: { status?: "parked" | "completed"; vehicleId?: number; plate?: string }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.vehicleId) query.set("vehicleId", String(params.vehicleId));
    if (params?.plate) query.set("plate", params.plate);
    const qs = query.toString();
    return apiFetch<{ sessions: ParkingSession[] }>(qs ? `/sessions.php?${qs}` : "/sessions.php");
  },
  lookup: (query: string) =>
    apiFetch<{ sessions: ParkingSession[] }>(`/sessions.php?lookup=${encodeURIComponent(query)}`),
  timeIn: (payload: {
    slotId?: number;
    autoAssign?: boolean;
    clientRequestId?: string;
    plateNumber: string;
    vehicleTypeId: string;
    passCategory: PassCategory;
    stickerNumber?: string;
    vipName?: string;
    driverName?: string;
    notes?: string;
    overrideWatchlist?: boolean;
  }) =>
    apiFetch<{
      message: string;
      session: ParkingSession;
      watchlistAlert?: Pick<WatchlistEntry, "id" | "plateNumber" | "severity" | "reason"> | null;
    }>("/sessions.php", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  timeOut: (payload: {
    sessionId?: number;
    slotId?: number;
    lookup?: string;
    referenceNumber?: string;
    paymentMethod?: PaymentMethod;
    lostTicket?: boolean;
    manualAdjustment?: number;
    adjustmentReason?: string;
  }) =>
    apiFetch<{ message: string; session: ParkingSession }>("/sessions.php", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};

export const reservationsApi = {
  list: () => apiFetch<{ reservations: BayReservation[] }>("/reservations.php"),
  create: (payload: { slotId: number; plateNumber: string; holdMinutes?: number }) =>
    apiFetch<{ message: string; reservation: BayReservation }>("/reservations.php", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  cancel: (id: number) =>
    apiFetch<{ message: string }>(`/reservations.php?id=${encodeURIComponent(String(id))}`, {
      method: "DELETE",
    }),
};

export const feesApi = {
  list: () => apiFetch<{ fees: FeeStructure[] }>("/fees.php"),
  update: (fees: FeeStructure[]) =>
    apiFetch<{ message: string; fees: FeeStructure[] }>("/fees.php", {
      method: "PUT",
      body: JSON.stringify({ fees }),
    }),
};

export const typesApi = {
  list: () => apiFetch<{ vehicleTypes: VehicleType[]; parkingTypes: ParkingType[] }>("/types.php"),
  saveVehicleType: (method: "POST" | "PUT", payload: VehicleType) =>
    apiFetch<{ message: string }>("/types.php", {
      method,
      body: JSON.stringify({ entity: "vehicleType", ...payload }),
    }),
  saveParkingType: (method: "POST" | "PUT", payload: ParkingType) =>
    apiFetch<{ message: string }>("/types.php", {
      method,
      body: JSON.stringify({ entity: "parkingType", ...payload }),
    }),
  remove: (entity: "vehicleType" | "parkingType", id: string) =>
    apiFetch<{ message: string }>(
      `/types.php?entity=${encodeURIComponent(entity)}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    ),
};

export const analyticsApi = {
  get: (period: ReportPeriod = "weekly") =>
    apiFetch<AnalyticsPayload>(`/analytics.php?period=${encodeURIComponent(period)}`),
};

export const notificationsApi = {
  get: () => apiFetch<NotificationsPayload>("/notifications.php"),
};

export const watchlistApi = {
  list: () => apiFetch<{ entries: WatchlistEntry[] }>("/watchlist.php"),
  checkPlate: (plate: string) =>
    apiFetch<{ match: WatchlistEntry | null }>(
      `/watchlist.php?plate=${encodeURIComponent(plate)}`
    ),
  create: (payload: { plateNumber: string; severity: WatchlistSeverity; reason: string }) =>
    apiFetch<{ message: string; id: number }>("/watchlist.php", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (payload: {
    id: number;
    severity?: WatchlistSeverity;
    reason?: string;
    active?: boolean;
  }) =>
    apiFetch<{ message: string }>("/watchlist.php", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id: number) =>
    apiFetch<{ message: string }>(`/watchlist.php?id=${encodeURIComponent(String(id))}`, {
      method: "DELETE",
    }),
};

export const publicOccupancyApi = {
  get: () => apiFetch<PublicOccupancyPayload>("/public_occupancy.php"),
};

export const auditLogsApi = {
  list: (limit = 100) =>
    apiFetch<{ logs: AuditLogEntry[] }>(`/audit_logs.php?limit=${encodeURIComponent(String(limit))}`),
};
