import type {
  AnalyticsPayload,
  AuthUser,
  FeeStructure,
  ParkingSession,
  ParkingSlot,
  ParkingType,
  PassCategory,
  SlotStatus,
  SlotZone,
  Vehicle,
  VehicleType,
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
  }) =>
    apiFetch<{ message: string; user: AuthUser }>("/auth/me.php", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};

export const vehiclesApi = {
  list: () => apiFetch<{ vehicles: Vehicle[] }>("/vehicles.php"),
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
  remove: (id: number) =>
    apiFetch<{ message: string }>(`/vehicles.php?id=${encodeURIComponent(String(id))}`, {
      method: "DELETE",
    }),
};

export const slotsApi = {
  list: (zone?: SlotZone) =>
    apiFetch<{ slots: ParkingSlot[] }>(zone ? `/slots.php?zone=${encodeURIComponent(zone)}` : "/slots.php"),
  updateStatus: (id: number, status: Exclude<SlotStatus, "occupied">) =>
    apiFetch<{ message: string }>("/slots.php", {
      method: "PUT",
      body: JSON.stringify({ id, status }),
    }),
};

export const sessionsApi = {
  list: (status?: "parked" | "completed") =>
    apiFetch<{ sessions: ParkingSession[] }>(
      status ? `/sessions.php?status=${encodeURIComponent(status)}` : "/sessions.php"
    ),
  lookup: (query: string) =>
    apiFetch<{ sessions: ParkingSession[] }>(`/sessions.php?lookup=${encodeURIComponent(query)}`),
  timeIn: (payload: {
    slotId: number;
    plateNumber: string;
    vehicleTypeId: string;
    passCategory: PassCategory;
    stickerNumber?: string;
    vipName?: string;
    driverName?: string;
    notes?: string;
  }) =>
    apiFetch<{ message: string; session: ParkingSession }>("/sessions.php", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  timeOut: (payload: {
    sessionId?: number;
    slotId?: number;
    lookup?: string;
    referenceNumber?: string;
  }) =>
    apiFetch<{ message: string; session: ParkingSession }>("/sessions.php", {
      method: "PUT",
      body: JSON.stringify(payload),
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
};

export const analyticsApi = {
  get: () => apiFetch<AnalyticsPayload>("/analytics.php"),
};
