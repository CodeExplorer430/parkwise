import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.locator("#identifier").fill(email);
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/(dashboard|admin)/);

  // Dismiss first-login role onboarding tour (auto-opens after lazy route mounts)
  const skipBtn = page.getByRole("button", { name: /Skip Tour/i });
  const tourShown = await skipBtn.waitFor({ state: "visible", timeout: 4000 }).then(() => true).catch(() => false);
  if (tourShown) {
    await skipBtn.click();
    await expect(skipBtn).toBeHidden();
  }
}

test.describe("ParkWise (BCP) End-to-End Browser Suite", () => {
  test("1. Public Landing and Guardhouse Kiosk render cleanly with zero console errors", async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Bestlink|Parking|ParkWise/i);
    await expect(page.getByText(/Bicycle \/ E-Bike/i).first()).toBeVisible();

    await page.goto("/kiosk");
    await expect(page.getByRole("heading", { name: /ParkWise Live Main Gate Occupancy Board/i })).toBeVisible();
    await expect(page.getByText(/Open Bays Now/i)).toBeVisible();
    await expect(page.getByText(/Motorcycle \(2W\)/i)).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("2. Driver RBAC lockdown, RA 10173 privacy, and Digital Pass QR zoom", async ({ page }) => {
    await signIn(page, "student.demo@bcp.edu.ph", "Student@123");
    await expect(page).toHaveURL(/\/dashboard/);

    // Hardware diagnostics button must be hidden for Drivers (RBAC-01)
    await expect(page.getByRole("button", { name: /Hardware diagnostics/i })).toHaveCount(0);

    // Live Bays: Driver cannot view another driver's plate in occupied bay C-03 (RA 10173)
    await page.getByRole("button", { name: /Live Bays/i }).first().click();
    await expect(page.getByRole("button", { name: /Bay C-03/i })).toBeVisible();
    await expect(page.getByText("OVR-5555")).toHaveCount(0);

    // Vehicles & Passes: Open QR Digital Pass inside #main-content and verify thermal simulator is hidden for Drivers
    await page.getByRole("button", { name: /My Vehicles & Pass/i }).first().click();
    await expect(page.getByText("D2K-841")).toBeVisible();
    await page.locator("#main-content").getByRole("button", { name: /Pass|QR/i }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("button", { name: /Thermal 80mm|Simulate Printer/i })).toHaveCount(0);
  });

  test("3. Gate Attendant full Check-In, QR Claim Stub, and Checkout with Receipt", async ({ page }) => {
    await signIn(page, "attendant@bcp.edu.ph", "Attendant@123");
    await expect(page).toHaveURL(/\/dashboard/);

    // Staff sees Hardware Diagnostics button & Kiosk link
    await expect(page.getByRole("button", { name: /Hardware diagnostics/i })).toBeVisible();

    const plate = `E2E-${Math.floor(100 + Math.random() * 899)}`;
    await page.getByLabel(/LTO Plate/i).fill(plate);
    await page.getByLabel(/Driver Name/i).fill("Playwright Test Driver");
    await page.getByRole("button", { name: /Confirm Gate Time-In/i }).click();

    await expect(page.getByText(plate).first()).toBeVisible();
    await page.getByRole("button", { name: /QR Stub/i }).click();
    const stubDialog = page.getByRole("dialog");
    await expect(stubDialog).toContainText(plate);
    await expect(stubDialog.getByRole("button", { name: /80mm|Print/i }).first()).toBeVisible();
    await page.keyboard.press("Escape");

    // Switch to Time-Out tab (mobile/narrow) or locate active row directly
    const timeOutTab = page.getByRole("button", { name: /^Time-Out/i });
    if (await timeOutTab.isVisible().catch(() => false)) {
      await timeOutTab.click();
    }
    await page.getByPlaceholder(/Scan or type Ref/i).fill(plate);
    await page.getByRole("button", { name: /^Find$/i }).click();
    await page.getByRole("button", { name: /Time-Out & Receipt/i }).first().click();

    await expect(page.getByRole("dialog")).toContainText(/Official Campus Parking Receipt/i);
    await expect(page.getByRole("dialog")).toContainText(plate);
  });

  test("4. Admin dynamic zone CRUD, bulk bay generation, bay edit, and cleanup", async ({ page }) => {
    await signIn(page, "admin@bcp.edu.ph", "Admin@123");
    await expect(page).toHaveURL(/\/admin/);

    // Navigate to Zones, Types & Campus Settings
    await page.getByRole("button", { name: /Types & Rates/i }).first().click();
    await expect(page.getByText(/Dynamic Campus Parking Zones/i)).toBeVisible();

    // Create custom zone e2e_annex
    await page.getByRole("button", { name: /Add Zone/i }).click();
    const zoneDialog = page.getByRole("dialog");
    await zoneDialog.getByLabel(/Zone ID/i).fill("e2e_annex");
    await zoneDialog.getByLabel(/Display Name/i).fill("E2E Annex Lot");
    await zoneDialog.getByRole("button", { name: /Save Zone/i }).click();
    await expect(page.getByText("E2E Annex Lot", { exact: true })).toBeVisible();

    // Navigate to Live Bays -> Bulk Generate 2 bays (EA-01..EA-02) inside e2e_annex
    await page.getByRole("button", { name: /Live Bays/i }).first().click();
    await expect(page.getByRole("button", { name: /^E2E Annex Lot$/i })).toBeVisible();
    await page.getByRole("button", { name: /Add Bay\(s\)/i }).click();
    const bayDialog = page.getByRole("dialog");
    await bayDialog.getByRole("button", { name: /Bulk Generate Row/i }).click();
    await bayDialog.getByLabel(/Prefix/i).fill("EA-");
    await bayDialog.getByLabel(/Start #/i).fill("1");
    await bayDialog.getByLabel(/Count/i).fill("2");
    await bayDialog.getByLabel(/Campus Zone/i).click();
    await page.getByRole("option", { name: "E2E Annex Lot" }).click();
    await bayDialog.getByLabel(/Floor \/ Section/i).fill("North Annex");
    await bayDialog.getByRole("button", { name: /Generate 2 Bays/i }).click();

    await page.getByRole("button", { name: /^E2E Annex Lot$/i }).click();
    await expect(page.getByRole("button", { name: /Bay EA-01/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Bay EA-02/i })).toBeVisible();

    // Delete both unused bays via Configure Bay editor
    for (const code of ["EA-01", "EA-02"]) {
      await page.getByRole("button", { name: new RegExp(`Bay ${code}`) }).click();
      await page.getByRole("button", { name: /Configure Bay/i }).click();
      await page.getByRole("button", { name: /Delete Bay/i }).click();
      await expect(page.getByRole("button", { name: new RegExp(`Bay ${code}`) })).toHaveCount(0);
    }

    // Delete empty custom zone e2e_annex
    await page.getByRole("button", { name: /Types & Rates/i }).first().click();
    await page.getByRole("button", { name: /Delete zone E2E Annex Lot/i }).click();
    await page.getByRole("button", { name: /^Delete Zone$/i }).click();
    await expect(page.getByText("E2E Annex Lot", { exact: true })).toHaveCount(0);
  });

  test("5. Mobile viewport (390x844) has zero horizontal overflow on Landing and Kiosk", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/", "/kiosk"]) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, `Horizontal overflow on ${route}`).toBeLessThanOrEqual(2);
    }
  });
});
