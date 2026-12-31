import { chromium } from "@playwright/test";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const CHROME = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) =>
  fs.existsSync(p)
);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForUrl(url, tries = 40) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await wait(300);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function signIn(page, email, password) {
  await page.goto("/login");
  await page.locator("#identifier").fill(email);
  await page.locator("#password").fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/(dashboard|admin)/, { timeout: 15_000 });
  const skip = page.getByRole("button", { name: /Skip Tour/i });
  const tourShown = await skip.waitFor({ state: "visible", timeout: 4000 }).then(() => true).catch(() => false);
  if (tourShown) {
    await skip.click();
    await skip.waitFor({ state: "hidden", timeout: 3000 }).catch(() => {});
  }
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "parkwise-demo-"));
  const sqliteFile = path.join(tmpDir, "demo.sqlite");
  const apiPort = 8196;
  const webPort = 4196;

  execFileSync("php", [
    "-r",
    '$pdo = new PDO("sqlite:" . $argv[1]); $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION); $pdo->exec(file_get_contents($argv[2]));',
    sqliteFile,
    path.join(ROOT, "backend/tests/test_schema_sqlite.sql"),
  ]);

  const phpProc = spawn(
    "php",
    ["-S", `127.0.0.1:${apiPort}`, "-t", path.join(ROOT, "backend"), path.join(ROOT, "backend/router.php")],
    { env: { ...process.env, PARKWISE_DB_DSN: `sqlite:${sqliteFile}` }, stdio: "ignore" }
  );

  const viteBin = path.join(ROOT, "node_modules/.bin/vite");
  const viteProc = spawn(viteBin, ["--host", "127.0.0.1", "--port", String(webPort), "--strictPort"], {
    cwd: ROOT,
    env: { ...process.env, VITE_BACKEND_URL: `http://127.0.0.1:${apiPort}` },
    stdio: "ignore",
  });

  const shots = [];
  const snap = async (page, seconds = 3.5) => {
    await wait(600);
    const file = path.join(tmpDir, `scene-${String(shots.length + 1).padStart(2, "0")}.png`);
    await page.screenshot({ path: file });
    shots.push({ file, seconds });
  };

  let browser;
  try {
    await waitForUrl(`http://127.0.0.1:${apiPort}/api/health.php`);
    await waitForUrl(`http://127.0.0.1:${webPort}/`);

    browser = await chromium.launch({ headless: true, executablePath: CHROME });
    const context = await browser.newContext({
      baseURL: `http://127.0.0.1:${webPort}`,
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    // 1. Landing Hero + Live Rates
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await snap(page, 3.5);
    await page.evaluate(() => window.scrollTo(0, 680));
    await snap(page, 3.0);

    // 2. Public Main Gate Kiosk Display (/kiosk)
    await page.goto("/kiosk");
    await page.waitForLoadState("networkidle");
    await snap(page, 3.5);

    // 3. Admin Login -> Executive Analytics
    await signIn(page, "admin@bcp.edu.ph", "Admin@123");
    await page.waitForLoadState("networkidle");
    await snap(page, 3.5);

    // 4. Dynamic Campus Zones & Settings
    await page.getByRole("button", { name: /Types & Rates/i }).first().click();
    await page.getByText(/Dynamic Campus Parking Zones/i).waitFor({ state: "visible" });
    await snap(page, 3.5);

    // 5. Live Bays + Bulk Row Generator Dialog
    await page.getByRole("button", { name: /Live Bays/i }).first().click();
    await page.getByRole("button", { name: /Add Bay\(s\)/i }).waitFor({ state: "visible" });
    await snap(page, 3.0);
    await page.getByRole("button", { name: /Add Bay\(s\)/i }).click();
    await page.getByRole("button", { name: /Bulk Generate Row/i }).click();
    await snap(page, 3.5);
    await page.keyboard.press("Escape");

    // 6. Main Gate Desk: Time-In -> QR Claim Stub -> Official Receipt
    await page.getByRole("button", { name: /Gate Desk/i }).first().click();
    await page.getByLabel(/LTO Plate/i).fill("BCP-2026");
    await page.getByLabel(/Driver Name/i).fill("Rodney Bagay (BSIT Demo)");
    await snap(page, 2.8);
    await page.getByRole("button", { name: /Confirm Gate Time-In/i }).click();
    await page.getByRole("button", { name: /QR Stub/i }).waitFor({ state: "visible" });
    await page.getByRole("button", { name: /QR Stub/i }).click();
    await snap(page, 3.5);
    await page.keyboard.press("Escape");

    await page.getByPlaceholder(/Scan or type Ref/i).fill("BCP-2026");
    await page.getByRole("button", { name: /^Find$/i }).click();
    await page.getByRole("button", { name: /Time-Out & Receipt/i }).first().click();
    await page.getByRole("dialog").waitFor({ state: "visible" });
    await snap(page, 3.5);
    await page.keyboard.press("Escape");

    // 7. Driver Portal (RA 10173 Privacy + Digital QR Pass)
    await page.request.post("/api/auth/logout.php");
    await signIn(page, "student.demo@bcp.edu.ph", "Student@123");
    await snap(page, 3.0);
    await page.getByRole("button", { name: /My Vehicles & Pass/i }).first().click();
    await page.getByText("D2K-841").waitFor({ state: "visible" });
    await page.locator("#main-content").getByRole("button", { name: /Pass|QR/i }).first().click();
    await page.getByRole("dialog").waitFor({ state: "visible" });
    await snap(page, 3.5);

    await context.close();
    await browser.close();
    browser = null;

    // Assemble crisp slideshow MP4 with smooth 0.5s xfade transitions via system ffmpeg
    const mp4Out = path.join(ROOT, "docs/media/parkwise-demo.mp4");
    const gifOut = path.join(ROOT, "docs/media/parkwise-demo.gif");
    const palette = path.join(tmpDir, "palette.png");

    const inputs = [];
    const filters = [];
    const fadeDur = 0.45;
    for (let i = 0; i < shots.length; i++) {
      inputs.push("-loop", "1", "-t", String(shots[i].seconds), "-i", shots[i].file);
      filters.push(`[${i}:v]fps=24,format=yuv420p,setsar=1[v${i}]`);
    }

    let offset = shots[0].seconds - fadeDur;
    let prev = "v0";
    for (let i = 1; i < shots.length; i++) {
      const outTag = i === shots.length - 1 ? "vout" : `xf${i}`;
      filters.push(
        `[${prev}][v${i}]xfade=transition=fade:duration=${fadeDur}:offset=${offset.toFixed(2)}[${outTag}]`
      );
      offset += shots[i].seconds - fadeDur;
      prev = outTag;
    }

    execFileSync(
      "ffmpeg",
      [
        "-y",
        ...inputs,
        "-filter_complex",
        filters.join(";"),
        "-map",
        "[vout]",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "24",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        mp4Out,
      ],
      { stdio: "ignore" }
    );

    execFileSync(
      "ffmpeg",
      ["-y", "-i", mp4Out, "-vf", "fps=4,scale=840:-1:flags=lanczos,palettegen=max_colors=128", palette],
      { stdio: "ignore" }
    );
    execFileSync(
      "ffmpeg",
      [
        "-y",
        "-i",
        mp4Out,
        "-i",
        palette,
        "-lavfi",
        "fps=4,scale=840:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=3",
        gifOut,
      ],
      { stdio: "ignore" }
    );

    const mp4Mb = (fs.statSync(mp4Out).size / 1024 / 1024).toFixed(2);
    const gifMb = (fs.statSync(gifOut).size / 1024 / 1024).toFixed(2);
    console.log(`PASS: Demo walkthrough recorded (${shots.length} scenes) -> ${mp4Out} (${mp4Mb} MB), ${gifOut} (${gifMb} MB)`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    viteProc.kill();
    phpProc.kill();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
