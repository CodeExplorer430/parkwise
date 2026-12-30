import type { PassCategory, SlotZone } from "../types/parking";

export function formatPeso(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₱${safe.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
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

export function getZoneLabel(zone: SlotZone): string {
  switch (zone) {
    case "2wheels":
      return "2 Wheels";
    case "3_4wheels":
      return "3–4 Wheels";
    case "6plus_wheels":
      return "6+ Wheels";
    case "vip":
      return "VIP Bay";
    case "pwd":
      return "PWD Accessible";
    default:
      return zone;
  }
}

export function getWheelImage(vehicleTypeId: string): string {
  switch (vehicleTypeId) {
    case "2wheels":
      return "/images/2wheel.jpg";
    case "3wheels":
      return "/images/3wheel.jpg";
    case "6plus_wheels":
      return "/images/8wheel.jpg";
    case "4wheels":
    default:
      return "/images/4wheel.jpg";
  }
}

export function getCompatibleZones(vehicleTypeId: string, passCategory: PassCategory): SlotZone[] {
  if (passCategory === "vip") {
    return ["vip", "3_4wheels"];
  }
  switch (vehicleTypeId) {
    case "2wheels":
      return ["2wheels"];
    case "3wheels":
      return ["3_4wheels", "pwd"];
    case "6plus_wheels":
      return ["6plus_wheels"];
    case "4wheels":
    default:
      return ["3_4wheels", "pwd"];
  }
}
