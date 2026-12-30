import assert from "node:assert/strict";
import test from "node:test";
import {
  computeSquareCenterCrop,
  getUserInitials,
  validateAvatarFileMeta,
} from "../avatar.ts";

test("computeSquareCenterCrop centers landscape and portrait photos cleanly", () => {
  assert.deepEqual(computeSquareCenterCrop(1200, 800), { sx: 200, sy: 0, size: 800 });
  assert.deepEqual(computeSquareCenterCrop(600, 1000), { sx: 0, sy: 200, size: 600 });
  assert.deepEqual(computeSquareCenterCrop(512, 512), { sx: 0, sy: 0, size: 512 });
});

test("validateAvatarFileMeta accepts standard photos and blocks SVG/oversized uploads", () => {
  assert.equal(validateAvatarFileMeta("image/jpeg", 250_000), null);
  assert.equal(validateAvatarFileMeta("image/webp", 42_000), null);
  assert.ok(validateAvatarFileMeta("image/svg+xml", 1024));
  assert.ok(validateAvatarFileMeta("image/png", 6 * 1024 * 1024));
  assert.ok(validateAvatarFileMeta("image/png", 0));
});

test("getUserInitials derives clean two-letter campus initials", () => {
  assert.equal(getUserInitials("Paolo Santos"), "PS");
  assert.equal(getUserInitials("Engr. Roberto Mendoza"), "ER");
  assert.equal(getUserInitials(""), "PW");
});
