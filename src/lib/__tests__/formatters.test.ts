import test from "node:test";
import assert from "node:assert/strict";
import {
  formatDuration,
  formatPeso,
  getCompatibleZones,
  getPassCategoryLabel,
  getWheelImage,
  getZoneLabel,
} from "../formatters.ts";

test("formatPeso renders Philippine Peso with two decimal places", () => {
  assert.equal(formatPeso(0), "₱0.00");
  assert.equal(formatPeso(40), "₱40.00");
  assert.equal(formatPeso(15234.5), "₱15,234.50");
  assert.equal(formatPeso(Number.NaN), "₱0.00");
});

test("formatDuration handles sub-hour, exact hour, and mixed durations", () => {
  assert.equal(formatDuration(0), "0 mins");
  assert.equal(formatDuration(1), "1 min");
  assert.equal(formatDuration(45), "45 mins");
  assert.equal(formatDuration(60), "1 hr");
  assert.equal(formatDuration(120), "2 hrs");
  assert.equal(formatDuration(95), "1h 35m");
});

test("getPassCategoryLabel maps BCP campus pass types", () => {
  assert.equal(getPassCategoryLabel("guest"), "Guest (No Sticker)");
  assert.equal(getPassCategoryLabel("sticker"), "With BCP Sticker");
  assert.equal(getPassCategoryLabel("vip"), "VIP Pass");
});

test("getZoneLabel and getWheelImage map BCP campus zones and assets", () => {
  assert.equal(getZoneLabel("2wheels"), "2 Wheels");
  assert.equal(getZoneLabel("3_4wheels"), "3–4 Wheels");
  assert.equal(getZoneLabel("6plus_wheels"), "6+ Wheels");
  assert.equal(getZoneLabel("vip"), "VIP Bay");
  assert.equal(getZoneLabel("pwd"), "PWD Accessible");
  assert.equal(getWheelImage("2wheels"), "/images/2wheel.jpg");
  assert.equal(getWheelImage("6plus_wheels"), "/images/8wheel.jpg");
});

test("getCompatibleZones routes VIP and wheel classes accurately", () => {
  assert.deepEqual(getCompatibleZones("4wheels", "vip"), ["vip", "3_4wheels"]);
  assert.deepEqual(getCompatibleZones("2wheels", "guest"), ["2wheels"]);
  assert.deepEqual(getCompatibleZones("6plus_wheels", "guest"), ["6plus_wheels"]);
});
