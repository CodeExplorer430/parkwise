import test from "node:test";
import assert from "node:assert/strict";
import {
  buildReceiptQrPayload,
  buildTicketQrPayload,
  buildVehiclePassQrPayload,
  encodeCode128B,
  parseCampusScanPayload,
} from "../barcode.ts";

test("encodeCode128B generates valid bar geometry and quiet zones", () => {
  const encoded = encodeCode128B("BCP-20261230-A101");
  assert.equal(encoded.text, "BCP-20261230-A101");
  assert.ok(encoded.bars.length > 40);
  // Start B + 17 chars + checksum + Stop = 19*11 + 13 + 20 quiet = 242 modules
  assert.equal(encoded.totalWidth, 242);
  assert.equal(encoded.bars[0].x, 10);
});

test("encodeCode128B strips non-printable characters safely", () => {
  const encoded = encodeCode128B("  NGA-4821\n\t  ");
  assert.equal(encoded.text, "NGA-4821");
  assert.ok(encoded.totalWidth > 100);
});

test("parseCampusScanPayload parses structured Ticket, Receipt, and Pass QR payloads", () => {
  const tkt = parseCampusScanPayload(buildTicketQrPayload("BCP-20261230-3712", "NGA-4821", "C-02"));
  assert.equal(tkt.kind, "ticket");
  assert.equal(tkt.query, "BCP-20261230-3712");
  if (tkt.kind === "ticket") {
    assert.equal(tkt.plateNumber, "NGA-4821");
    assert.equal(tkt.slotCode, "C-02");
  }

  const orPayload = parseCampusScanPayload(
    buildReceiptQrPayload("OR-20261230-9A4A", "BCP-20261230-3712", "NGA-4821", 80)
  );
  assert.equal(orPayload.kind, "receipt");
  assert.equal(orPayload.query, "BCP-20261230-3712");

  const pass = parseCampusScanPayload(
    buildVehiclePassQrPayload("D2K-841", "sticker", "BCP-MV-2026-0104")
  );
  assert.equal(pass.kind, "pass");
  assert.equal(pass.query, "D2K-841");
  if (pass.kind === "pass") {
    assert.equal(pass.stickerNumber, "BCP-MV-2026-0104");
  }
});

test("parseCampusScanPayload detects raw BCP ticket codes, stickers, and plates", () => {
  assert.equal(parseCampusScanPayload("bcp-20261230-w102").kind, "ticket");
  assert.equal(parseCampusScanPayload("BCP-MV-2026-0104").kind, "pass");
  assert.equal(parseCampusScanPayload("OR-20261230-0018").kind, "receipt");
  const raw = parseCampusScanPayload("NGA-4821");
  assert.equal(raw.kind, "raw");
  assert.equal(raw.query, "NGA-4821");
});
