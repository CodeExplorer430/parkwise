import type { ParkingZone, PassCategory, SlotZone } from "../types/parking";

export function formatPeso(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₱${safe.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Returns YYYY-MM-DD in Asia/Manila (PHT, UTC+8) so midnight..07:59 PHT reports and
 * Z-Reading document numbers never carry yesterday's UTC calendar date.
 */
export function getManilaDateIso(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatDuration(minutes: number): string {
  const safe = Math.max(0, Math.round(minutes));
  if (safe < 60) {
    return `${safe} min${safe === 1 ? "" : "s"}`;
  }
  const hrs = Math.floor(safe / 60);
  const rem = safe % 60;
  if (rem === 0) {
    return `${hrs} hr${hrs === 1 ? "" : "s"}`;
  }
  return `${hrs}h ${rem}m`;
}

export function getPassCategoryLabel(category: PassCategory): string {
  switch (category) {
    case "sticker":
      return "With BCP Sticker";
    case "vip":
      return "VIP Pass";
    case "guest":
    default:
      return "Guest (No Sticker)";
  }
}

export function getZoneLabel(zone: SlotZone, zoneName?: string): string {
  if (zoneName && zoneName.trim() !== "") {
    return zoneName;
  }
  switch (zone) {
    case "bicycle_ebike":
      return "Bicycle / E-Bike";
    case "motorcycle":
      return "Motorcycle (2W)";
    case "tricycle_etrike":
      return "Tricycle / E-Trike";
    case "car_suv":
      return "Car / SUV (4W)";
    case "van_service":
      return "Service Van";
    case "vip":
      return "VIP Bay";
    case "pwd":
      return "PWD Accessible";
    default:
      return zone
        .split("_")
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
  }
}

export function getWheelImage(vehicleTypeId: string): string {
  switch (vehicleTypeId) {
    case "bicycle_ebike":
    case "motorcycle":
      return "/images/2wheel.jpg";
    case "tricycle_etrike":
      return "/images/3wheel.jpg";
    case "van_service":
      return "/images/8wheel.jpg";
    case "car_suv":
    default:
      return "/images/4wheel.jpg";
  }
}

export function getCompatibleZones(
  vehicleTypeId: string,
  passCategory: PassCategory,
  dynamicZones?: ParkingZone[]
): SlotZone[] {
  if (dynamicZones && dynamicZones.length > 0) {
    const vipMatches: SlotZone[] = [];
    const primary: SlotZone[] = [];
    const secondary: SlotZone[] = [];
    for (const z of dynamicZones) {
      const allowed = z.allowedVehicleTypes ?? [];
      if (passCategory === "vip") {
        if (z.vipOnly && (allowed.length === 0 || allowed.includes(vehicleTypeId))) {
          vipMatches.push(z.id);
        } else if (!z.vipOnly && allowed.includes(vehicleTypeId)) {
          secondary.push(z.id);
        }
      } else if (!z.vipOnly && allowed.includes(vehicleTypeId)) {
        if (z.id === vehicleTypeId) {
          primary.push(z.id);
        } else {
          secondary.push(z.id);
        }
      }
    }
    const merged = Array.from(new Set([...vipMatches, ...primary, ...secondary]));
    if (merged.length > 0) return merged;
  }

  if (passCategory === "vip") {
    return ["vip", "car_suv"];
  }
  switch (vehicleTypeId) {
    case "bicycle_ebike":
      return ["bicycle_ebike"];
    case "motorcycle":
      return ["motorcycle"];
    case "tricycle_etrike":
      return ["tricycle_etrike", "pwd"];
    case "van_service":
      return ["van_service", "car_suv"];
    case "car_suv":
    default:
      return ["car_suv", "pwd"];
  }
}
