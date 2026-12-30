import test from "node:test";
import assert from "node:assert/strict";
import { buildEscPosCommands, formatEscPosTranscript, type SlipDocument } from "../escpos.ts";

const SAMPLE_SLIP: SlipDocument = {
  title: "Campus Gate Entry Claim Stub",
  subtitle: "Bestlink College of the Philippines — MV Campus",
  paperFormat: "80mm",
  docNumber: "BCP-20261230-3563",
  rows: [
    { label: "Plate Number", value: "NGA-4821", bold: true },
    { label: "Bay", value: "C-02 (Car / SUV)" },
    { label: "Time-In", value: "2026-12-30 20:15:00" },
  ],
  highlight: { label: "Free Grace", value: "15 mins" },
  qrPayload: "PW|TKT|BCP-20261230-3563|NGA-4821|C-02",
  barcodeValue: "BCP-20261230-3563",
  footerLines: ["Present stub at exit gate."],
};

test("buildEscPosCommands emits ESC @ init header and GS V partial cut trailer", () => {
  const bytes = buildEscPosCommands(SAMPLE_SLIP);
  assert.ok(bytes instanceof Uint8Array);
  assert.ok(bytes.length > 150);
  // ESC @
  assert.equal(bytes[0], 0x1b);
  assert.equal(bytes[1], 0x40);
  // Ends with GS V 66 0 (partial cut)
  assert.equal(bytes[bytes.length - 4], 0x1d);
  assert.equal(bytes[bytes.length - 3], 0x56);
  assert.equal(bytes[bytes.length - 2], 0x42);
  assert.equal(bytes[bytes.length - 1], 0x00);
});

test("formatEscPosTranscript formats 58mm and 80mm thermal commands with PHP ASCII fallback", () => {
  const slip58: SlipDocument = {
    ...SAMPLE_SLIP,
    paperFormat: "58mm",
    highlight: { label: "Total Settled", value: "₱80.00" },
  };
  const transcript = formatEscPosTranscript(slip58);
  assert.ok(transcript.includes("58MM"));
  assert.ok(transcript.includes("PHP 80.00"));
  assert.ok(transcript.includes("[GS ( k] QR MODEL-2:"));
  assert.ok(transcript.includes("[GS k 73] CODE128B: BCP-20261230-3563"));
});
