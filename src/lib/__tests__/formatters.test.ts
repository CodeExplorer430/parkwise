import test from "node:test";
import assert from "node:assert/strict";
import {
  formatDuration,
  formatPeso,
  getCompatibleZones,
  getManilaDateIso,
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

test("getZoneLabel and getWheelImage map realistic BCP Millionaire's Village campus zones", () => {
  assert.equal(getZoneLabel("bicycle_ebike"), "Bicycle / E-Bike");
  assert.equal(getZoneLabel("motorcycle"), "Motorcycle (2W)");
  assert.equal(getZoneLabel("tricycle_etrike"), "Tricycle / E-Trike");
  assert.equal(getZoneLabel("car_suv"), "Car / SUV (4W)");
  assert.equal(getZoneLabel("van_service"), "Service Van");
  assert.equal(getZoneLabel("vip"), "VIP Bay");
  assert.equal(getZoneLabel("pwd"), "PWD Accessible");
  assert.equal(getWheelImage("motorcycle"), "/images/2wheel.jpg");
  assert.equal(getWheelImage("car_suv"), "/images/4wheel.jpg");
});

test("getCompatibleZones routes VIP and campus vehicle classes accurately", () => {
  assert.deepEqual(getCompatibleZones("car_suv", "vip"), ["vip", "car_suv"]);
  assert.deepEqual(getCompatibleZones("bicycle_ebike", "sticker"), ["bicycle_ebike"]);
  assert.deepEqual(getCompatibleZones("motorcycle", "guest"), ["motorcycle"]);
  assert.deepEqual(getCompatibleZones("van_service", "guest"), ["van_service", "car_suv"]);
});

test("getManilaDateIso returns Asia/Manila calendar date across UTC midnight boundary", () => {
  // 2026-12-30 16:30:00Z == 2026-12-31 00:30:00 Asia/Manila (PHT)
  assert.equal(getManilaDateIso(new Date("2026-12-30T16:30:00Z")), "2026-12-31");
  assert.equal(getManilaDateIso(new Date("2026-12-30T15:59:00Z")), "2026-12-30");
});

test("getCompatibleZones and getZoneLabel honor dynamic admin-configured zones", () => {
  assert.equal(getZoneLabel("ev_annex", "North EV Annex"), "North EV Annex");
  assert.equal(getZoneLabel("north_annex"), "North Annex");
  const dynamicZones = [
    { id: "ev_annex", name: "North EV Annex", description: "", colorHex: "#059669", allowedVehicleTypes: ["car_suv"], vipOnly: false, sortOrder: 10 },
    { id: "vip_exec", name: "Executive VIP", description: "", colorHex: "#A16207", allowedVehicleTypes: ["car_suv"], vipOnly: true, sortOrder: 20 },
  ];
  assert.deepEqual(getCompatibleZones("car_suv", "guest", dynamicZones), ["ev_annex"]);
  assert.deepEqual(getCompatibleZones("car_suv", "vip", dynamicZones), ["vip_exec", "ev_annex"]);
});
