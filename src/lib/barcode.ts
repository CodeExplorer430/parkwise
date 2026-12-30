/**
 * Zero-dependency Code 128B SVG barcode encoder & ParkWise BCP scan payload helpers.
 */

const CODE128_PATTERNS: readonly string[] = [
  "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312",
  "132212", "221213", "221312", "231212", "112232", "122132", "122231", "113222",
  "123122", "123221", "223211", "221132", "221231", "213212", "223112", "312131",
  "311222", "321122", "321221", "312212", "322112", "322211", "212123", "212321",
  "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
  "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121",
  "313121", "211331", "231131", "213113", "213311", "213131", "311123", "311321",
  "331121", "312113", "312311", "332111", "314111", "221411", "431111", "111224",
  "111422", "121124", "121421", "141122", "141221", "112214", "112412", "122114",
  "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
  "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112",
  "421211", "212141", "214121", "412121", "111143", "111341", "131141", "114113",
  "114311", "411113", "411311", "113141", "114131", "311141", "411131",
  "211412", // 103: Start A
  "211214", // 104: Start B
  "211232", // 105: Start C
  "2331112", // 106: Stop
];

export interface Code128Result {
  text: string;
  totalWidth: number;
  bars: Array<{ x: number; width: number }>;
}

/**
 * Encodes printable ASCII (32..126) using Code 128B with modulo-103 checksum and quiet zones.
 */
export function encodeCode128B(rawText: string): Code128Result {
  const sanitized = rawText
    .trim()
    .replace(/[^\x20-\x7E]/g, "")
    .slice(0, 48);
  const text = sanitized || "PARKWISE";

  const codes: number[] = [104]; // Start B
  let checksum = 104;

  for (let i = 0; i < text.length; i++) {
    const val = text.charCodeAt(i) - 32;
    codes.push(val);
    checksum += val * (i + 1);
  }
  codes.push(checksum % 103);
  codes.push(106); // Stop

  const quietZone = 10;
  let cursor = quietZone;
  const bars: Array<{ x: number; width: number }> = [];

  for (const code of codes) {
    const pattern = CODE128_PATTERNS[code];
    for (let idx = 0; idx < pattern.length; idx++) {
      const width = Number(pattern[idx]);
      if (idx % 2 === 0) {
        bars.push({ x: cursor, width });
      }
      cursor += width;
    }
  }

  return {
    text,
    totalWidth: cursor + quietZone,
    bars,
  };
}

export function buildTicketQrPayload(
  referenceNumber: string,
  plateNumber: string,
  slotCode: string
): string {
  return `PW|TKT|${referenceNumber}|${plateNumber}|${slotCode}`;
}

export function buildReceiptQrPayload(
  receiptNumber: string,
  referenceNumber: string,
  plateNumber: string,
  amountDue: number
): string {
  return `PW|OR|${receiptNumber}|${referenceNumber}|${plateNumber}|${amountDue.toFixed(2)}`;
}

export function buildVehiclePassQrPayload(
  plateNumber: string,
  passCategory: string,
  stickerNumber?: string | null
): string {
  return `PW|PASS|${plateNumber}|${passCategory}|${stickerNumber ?? ""}`;
}

export type ParsedCampusScan =
  | { kind: "ticket"; query: string; referenceNumber: string; plateNumber?: string; slotCode?: string }
  | { kind: "receipt"; query: string; receiptNumber: string; referenceNumber?: string }
  | { kind: "pass"; query: string; plateNumber: string; passCategory?: string; stickerNumber?: string }
  | { kind: "raw"; query: string };

export function parseCampusScanPayload(rawInput: string): ParsedCampusScan {
  const cleaned = rawInput.trim().toUpperCase();
  if (cleaned.startsWith("PW|")) {
    const parts = cleaned.split("|");
    if (parts[1] === "TKT" && parts[2]) {
      return {
        kind: "ticket",
        query: parts[2],
        referenceNumber: parts[2],
        plateNumber: parts[3] || undefined,
        slotCode: parts[4] || undefined,
      };
    }
    if (parts[1] === "OR" && parts[2]) {
      return {
        kind: "receipt",
        query: parts[3] || parts[2],
        receiptNumber: parts[2],
        referenceNumber: parts[3] || undefined,
      };
    }
    if (parts[1] === "PASS" && parts[2]) {
      return {
        kind: "pass",
        query: parts[2],
        plateNumber: parts[2],
        passCategory: parts[3]?.toLowerCase() || undefined,
        stickerNumber: parts[4] || undefined,
      };
    }
  }

  if (/^BCP-\d{8}-[A-Z0-9]{4,}$/.test(cleaned)) {
    return { kind: "ticket", query: cleaned, referenceNumber: cleaned };
  }
  if (/^OR-\d{8}-[A-Z0-9]{4,}$/.test(cleaned)) {
    return { kind: "receipt", query: cleaned, receiptNumber: cleaned };
  }
  if (/^BCP-MV-\d{4}-[A-Z0-9]+$/.test(cleaned)) {
    return { kind: "pass", query: cleaned, plateNumber: "", stickerNumber: cleaned };
  }

  return { kind: "raw", query: cleaned };
}
