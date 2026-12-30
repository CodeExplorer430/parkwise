/**
 * Pure TypeScript ESC/POS binary command generator for 58mm & 80mm POS thermal printers.
 * Supports raw .bin spool export, virtual printer simulation, and optional WebSerial printing.
 */

export type PaperFormat = "58mm" | "80mm" | "a4";

export interface SlipRow {
  label: string;
  value: string;
  bold?: boolean;
}

export interface SlipDocument {
  title: string;
  subtitle: string;
  paperFormat: PaperFormat;
  docNumber: string;
  badgeText?: string;
  rows: SlipRow[];
  highlight?: { label: string; value: string };
  qrPayload?: string;
  barcodeValue?: string;
  footerLines?: string[];
  signatureLines?: string[];
}

function toAsciiBytes(text: string): number[] {
  const clean = text.replace(/₱/g, "PHP ").replace(/[^\x20-\x7E]/g, " ");
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    out.push(clean.charCodeAt(i));
  }
  return out;
}

function padPair(label: string, value: string, cols: number): string {
  const left = label.replace(/₱/g, "PHP ").trim();
  const right = value.replace(/₱/g, "PHP ").trim();
  const gap = Math.max(1, cols - left.length - right.length);
  if (left.length + right.length + 1 <= cols) {
    return `${left}${" ".repeat(gap)}${right}`;
  }
  return `${left.slice(0, Math.max(8, cols - right.length - 1))} ${right}`;
}

export function buildEscPosCommands(doc: SlipDocument): Uint8Array {
  const cols = doc.paperFormat === "58mm" ? 32 : 42;
  const divider = "-".repeat(cols);
  const bytes: number[] = [];

  const push = (...nums: number[]) => bytes.push(...nums);
  const line = (text = "") => {
    bytes.push(...toAsciiBytes(text), 0x0a);
  };

  // ESC @ (Initialize printer)
  push(0x1b, 0x40);
  // Center header + bold
  push(0x1b, 0x61, 0x01, 0x1b, 0x45, 0x01);
  line("BESTLINK COLLEGE OF THE PH");
  push(0x1b, 0x45, 0x00);
  line("Millionaire's Village Campus");
  line(doc.title.toUpperCase());
  line(doc.docNumber);
  line(divider);

  // Left-aligned body rows
  push(0x1b, 0x61, 0x00);
  for (const row of doc.rows) {
    if (row.bold) push(0x1b, 0x45, 0x01);
    line(padPair(row.label, row.value, cols));
    if (row.bold) push(0x1b, 0x45, 0x00);
  }

  if (doc.highlight) {
    line(divider);
    push(0x1b, 0x45, 0x01);
    line(padPair(doc.highlight.label.toUpperCase(), doc.highlight.value, cols));
    push(0x1b, 0x45, 0x00);
  }

  line(divider);
  push(0x1b, 0x61, 0x01);

  // Native ESC/POS QR Code (Model 2, size 5, ECC M)
  if (doc.qrPayload) {
    const qrBytes = toAsciiBytes(doc.qrPayload);
    const storeLen = qrBytes.length + 3;
    const pL = storeLen & 0xff;
    const pH = (storeLen >> 8) & 0xff;
    push(0x1d, 0x28, 0x6b, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00); // Model 2
    push(0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x43, 0x05); // Module size 5
    push(0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x45, 0x31); // ECC M
    push(0x1d, 0x28, 0x6b, pL, pH, 0x31, 0x50, 0x30, ...qrBytes); // Store
    push(0x1d, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30); // Print QR
    line("");
  }

  // Native ESC/POS Code 128B Barcode (GS k 73 n {B data)
  if (doc.barcodeValue) {
    const bcData = [0x7b, 0x42, ...toAsciiBytes(doc.barcodeValue)];
    push(0x1d, 0x68, 52); // Height 52 dots
    push(0x1d, 0x77, 2); // Width 2
    push(0x1d, 0x48, 2); // HRI below bars
    push(0x1d, 0x6b, 73, bcData.length, ...bcData);
    line("");
  }

  for (const sig of doc.signatureLines ?? []) {
    line("");
    line("________________________");
    line(sig);
  }

  for (const fl of doc.footerLines ?? []) {
    line(fl);
  }

  // Feed 3 lines + GS V 66 0 (Partial cut)
  push(0x0a, 0x0a, 0x0a, 0x1d, 0x56, 0x42, 0x00);
  return new Uint8Array(bytes);
}

export function formatEscPosTranscript(doc: SlipDocument): string {
  const cols = doc.paperFormat === "58mm" ? 32 : 42;
  const divider = "-".repeat(cols);
  const out: string[] = [
    "[ESC @] INIT THERMAL PRINTER (" + doc.paperFormat.toUpperCase() + ")",
    "[ESC a 1] CENTER",
    "BESTLINK COLLEGE OF THE PH",
    "Millionaire's Village Campus",
    doc.title.toUpperCase(),
    doc.docNumber,
    divider,
    "[ESC a 0] LEFT",
    ...doc.rows.map((r) => padPair(r.label, r.value, cols)),
  ];
  if (doc.highlight) {
    out.push(divider, padPair(doc.highlight.label.toUpperCase(), doc.highlight.value, cols));
  }
  out.push(divider);
  if (doc.qrPayload) out.push(`[GS ( k] QR MODEL-2: ${doc.qrPayload}`);
  if (doc.barcodeValue) out.push(`[GS k 73] CODE128B: ${doc.barcodeValue}`);
  out.push("[GS V 66] PARTIAL CUT");
  return out.join("\n");
}

export function downloadEscPosSpool(doc: SlipDocument): void {
  const bytes = buildEscPosCommands(doc);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([buffer], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `parkwise-${doc.docNumber.toLowerCase()}-${doc.paperFormat}.escpos.bin`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function printEscPosWebSerial(doc: SlipDocument): Promise<void> {
  const nav = navigator as Navigator & {
    serial?: {
      requestPort: () => Promise<{
        open: (opts: { baudRate: number }) => Promise<void>;
        writable: WritableStream<Uint8Array> | null;
        close: () => Promise<void>;
      }>;
    };
  };
  if (!nav.serial) {
    throw new Error("WebSerial is only supported on Chrome/Edge desktop over HTTPS.");
  }
  const port = await nav.serial.requestPort();
  await port.open({ baudRate: 9600 });
  const writer = port.writable?.getWriter();
  if (!writer) {
    await port.close();
    throw new Error("Unable to open writable stream to thermal printer.");
  }
  try {
    await writer.write(buildEscPosCommands(doc));
  } finally {
    writer.releaseLock();
    await port.close();
  }
}
