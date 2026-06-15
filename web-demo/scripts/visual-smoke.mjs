import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "visual-report");
const screenshotDir = path.join(outDir, "screenshots");
const port = Number(process.env.MEETIME_VISUAL_PORT || 5174);
const baseUrl = process.env.MEETIME_VISUAL_URL || `http://127.0.0.1:${port}`;

const checks = [];
const gaps = [];
const screenshots = [];

function record(name, passed, detail = "") {
  checks.push({ name, passed, detail });
  if (!passed) gaps.push(`${name}${detail ? `: ${detail}` : ""}`);
}

async function isPortOpen(targetPort) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(true));
    server.once("listening", () => {
      server.close(() => resolve(false));
    });
    server.listen(targetPort, "127.0.0.1");
  });
}

async function waitForServer(url, timeoutMs = 20_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // Keep polling until Vite is ready.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Server did not respond at ${url}`);
}

async function click(page, name) {
  const locator = page.getByRole("button", { name, exact: true });
  await locator.waitFor({ state: "visible", timeout: 5000 });
  const count = await locator.count();
  if (count !== 1) throw new Error(`Expected one "${name}" button, found ${count}`);
  await locator.click();
}

async function pageState(page) {
  return page.evaluate(() => {
    const phone = document.querySelector(".phone")?.getBoundingClientRect();
    const phoneContent = document.querySelector(".phone-content");
    const bottomNav = document.querySelector(".bottom-nav");
    return {
      text: document.body.innerText,
      hasBottomNav: Boolean(bottomNav),
      bottomNavItemCount: document.querySelectorAll(".bottom-nav .nav-item").length,
      bottomNavColumnCount: bottomNav ? getComputedStyle(bottomNav).gridTemplateColumns.split(" ").length : 0,
      hasFrameworkOverlay: Boolean(document.querySelector("vite-error-overlay")),
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
      phoneFitsViewport: phone ? phone.top >= 0 && phone.bottom <= window.innerHeight : false,
      phoneContentScrollbarHidden: phoneContent ? getComputedStyle(phoneContent).scrollbarWidth === "none" : false,
      hasLeafletMap: Boolean(document.querySelector(".leaflet-container")),
      leafletMarkerCount: document.querySelectorAll(".meet-map-marker").length,
      hasLeafletControls: Boolean(document.querySelector(".leaflet-control-zoom"))
    };
  });
}

async function capture(page, name, expectedText = []) {
  const filename = `${String(screenshots.length + 1).padStart(2, "0")}-${name}.png`;
  const filepath = path.join(screenshotDir, filename);
  await page.screenshot({ path: filepath, fullPage: false });
  screenshots.push({ name, filename });

  const state = await pageState(page);
  record(`${name}: no horizontal overflow`, !state.horizontalOverflow);
  record(`${name}: phone fits viewport`, state.phoneFitsViewport);
  record(`${name}: no framework overlay`, !state.hasFrameworkOverlay);

  for (const text of expectedText) {
    record(`${name}: contains "${text}"`, state.text.includes(text));
  }

  return state;
}

async function openDemoBooking(page, branchName, accept = true) {
  await page.goto(`${baseUrl}?branch=${branchName}-${Date.now()}`, { waitUntil: "networkidle" });
  await click(page, "Start setup");
  await click(page, "Save profile");
  await click(page, "Submit KYC");
  await click(page, "Complete demo check");
  await click(page, "Publish and open Discover");
  await page.getByRole("button", { name: "Open Alina" }).click();
  await click(page, "Book time");
  await click(page, "Send request and hold TIME");
  if (accept) {
    await click(page, "Open guest details");
    await click(page, "Accept request");
    await click(page, "Back to bookings");
  }
}

async function openBookTime(page, branchName, params = "") {
  const query = new URLSearchParams(`branch=${branchName}-${Date.now()}${params ? `&${params}` : ""}`);
  await page.goto(`${baseUrl}?${query.toString()}`, { waitUntil: "networkidle" });
  await click(page, "Start setup");
  await click(page, "Save profile");
  await click(page, "Submit KYC");
  await click(page, "Complete demo check");
  await click(page, "Publish and open Discover");
  await page.getByRole("button", { name: "Open Alina" }).click();
  await click(page, "Book time");
}

async function openReadyApp(page, branchName, params = "") {
  const query = new URLSearchParams(`branch=${branchName}-${Date.now()}${params ? `&${params}` : ""}`);
  await page.goto(`${baseUrl}?${query.toString()}`, { waitUntil: "networkidle" });
  await click(page, "Start setup");
  await click(page, "Save profile");
  await click(page, "Submit KYC");
  await click(page, "Complete demo check");
  await click(page, "Publish and open Discover");
}

async function run() {
  await rm(outDir, { recursive: true, force: true });
  await mkdir(screenshotDir, { recursive: true });

  let serverProcess;
  if (!process.env.MEETIME_VISUAL_URL) {
    if (await isPortOpen(port)) {
      throw new Error(`Port ${port} is already in use. Set MEETIME_VISUAL_PORT or MEETIME_VISUAL_URL.`);
    }

    serverProcess = spawn("npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", String(port)], {
      cwd: root,
      stdio: "ignore"
    });
    await waitForServer(baseUrl);
  }

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const consoleIssues = [];
  const watchConsole = (targetPage) => {
    targetPage.on("console", (message) => {
      if (["error", "warning"].includes(message.type())) consoleIssues.push(`${message.type()}: ${message.text()}`);
    });
    targetPage.on("pageerror", (error) => consoleIssues.push(`pageerror: ${error.message}`));
  };
  watchConsole(page);

  try {
    await page.goto(baseUrl, { waitUntil: "networkidle" });
    const welcome = await capture(page, "onboarding-welcome", ["Welcome", "Start setup", "KYC before map"]);
    record("Discover is hidden before KYC", !welcome.text.includes("People available today"));
    record("Bottom navigation is hidden before KYC", !welcome.hasBottomNav);

    await click(page, "Start setup");
    await capture(page, "profile-setup", ["Public profile", "Display name", "Intro", "Safe place", "Save profile"]);

    await page.getByLabel("Display name").fill("");
    await click(page, "Save profile");
    await capture(page, "profile-validation", ["Display name is required"]);
    await page.getByLabel("Display name").fill("Alex");

    await click(page, "Save profile");
    await capture(page, "kyc-required", ["Required before Discover", "Submit KYC", "Map access"]);

    await click(page, "Submit KYC");
    await capture(page, "kyc-pending", ["Review pending", "Complete demo check", "Simulate rejection", "Locked"]);

    await click(page, "Simulate rejection");
    await capture(page, "kyc-rejected", ["KYC rejected", "Document photo was unreadable", "Retry KYC"]);

    await click(page, "Retry KYC");
    await capture(page, "kyc-retry-pending", ["Review pending", "Complete demo check", "KYC review"]);

    await click(page, "Complete demo check");
    const publish = await capture(page, "publish-availability", ["Publish availability", "Publish and open Discover"]);
    record("Bottom navigation stays hidden before publishing", !publish.hasBottomNav);

    await click(page, "Publish and open Discover");
    const discover = await capture(page, "discover-map", [
      "People available today",
      "You are visible",
      "Live now on the map",
      "Live map",
      "Dubai Marina"
    ]);
    record("Bottom navigation appears after publish", discover.hasBottomNav);
    record("Bottom navigation has 4 items", discover.bottomNavItemCount === 4, `${discover.bottomNavItemCount} items found`);
    record("Bottom navigation uses 4 equal columns", discover.bottomNavColumnCount === 4, `${discover.bottomNavColumnCount} columns found`);
    record("Discover uses Leaflet map module", discover.hasLeafletMap);
    record("Discover renders nearby map markers", discover.leafletMarkerCount >= 3, `${discover.leafletMarkerCount} markers found`);
    record("Discover shows map zoom controls", discover.hasLeafletControls);

    await click(page, "Bookings");
    await capture(page, "host-incoming-request", [
      "Bookings",
      "Incoming",
      "Upcoming",
      "Completed",
      "Issues",
      "Calendar",
      "Today",
      "All",
      "Incoming requests",
      "Maya, 29",
      "Today 19:30",
      "Risk signals",
      "Accept incoming",
      "Reject incoming"
    ]);
    await click(page, "Accept incoming");
    const hostAccepted = await capture(page, "host-incoming-accepted", [
      "Upcoming",
      "Host booking",
      "Incoming accepted",
      "Check-in opens for Maya",
      "Escrow held by guest",
      "Open host details"
    ]);
    record("host-incoming-accepted: host pass only in detail", !hostAccepted.text.includes("Host pass"));
    record("host-incoming-accepted: timeline only in detail", !hostAccepted.text.includes("Meet and scan"));
    await click(page, "Open host details");
    await capture(page, "host-booking-detail", [
      "Booking detail",
      "Host booking",
      "Participants",
      "Maya",
      "Escrow",
      "Held by guest",
      "Timeline",
      "Host pass"
    ]);
    await click(page, "Back to bookings");
    await click(page, "Discover");

    await page.getByRole("button", { name: "Open Alina" }).click();
    await capture(page, "user-profile", ["Alina, 26", "Book time", "TIME verified"]);

    await click(page, "Book time");
    await capture(page, "book-time", ["Choose duration", "Choose time", "Payment readiness", "Wallet ready", "Send request and hold TIME"]);

    await click(page, "Send request and hold TIME");
    const bookingRequest = await capture(page, "booking-request", [
      "Bookings",
      "Upcoming",
      "Guest booking",
      "Request sent",
      "Waiting for host",
      "Open guest details"
    ]);
    record("booking-request: host decision only in detail", !bookingRequest.text.includes("Accept request"));
    record("booking-request: request timeline only in detail", !bookingRequest.text.includes("Host decision"));

    await click(page, "Open guest details");
    await capture(page, "guest-booking-request-detail", [
      "Booking detail",
      "Guest booking",
      "Request sent",
      "Waiting for host",
      "Accept request",
      "Reject request",
      "Timeline"
    ]);
    await click(page, "Accept request");
    await click(page, "Back to bookings");
    const bookingHandshake = await capture(page, "booking-handshake", [
      "Upcoming",
      "Guest booking",
      "Host accepted request",
      "Open guest details"
    ]);
    record("booking-handshake: check-in actions only in detail", !bookingHandshake.text.includes("I scanned host"));
    record("booking-handshake: issue actions only in detail", !bookingHandshake.text.includes("Report issue"));

    await click(page, "Open guest details");
    await capture(page, "guest-booking-detail", [
      "Booking detail",
      "Guest booking",
      "Participants",
      "Alina",
      "Escrow",
      "Held",
      "Check-in",
      "Cancel/refund",
      "Report issue"
    ]);
    await click(page, "Back to bookings");

    await click(page, "Discover");
    await capture(page, "discover-busy-host", ["Busy now", "Busy"]);
    await click(page, "Bookings");

    await click(page, "Open guest details");
    await click(page, "I scanned host");
    await click(page, "Host scanned me");
    await click(page, "I completed");
    await click(page, "Host completed");
    await click(page, "Back to bookings");
    await capture(page, "booking-completed", ["Completed", "Meeting completed", "Escrow released", "Review this meet"]);

    await click(page, "Submit review");
    await capture(page, "review-submitted", ["Review submitted", "reputation updated"]);

    await click(page, "Wallet");
    await capture(page, "wallet-released", ["TIME balance", "Host payout released", "Reward pending after confirmed meet"]);

    await click(page, "Profile");
    await capture(page, "profile-host-publishing", ["Host availability", "Accepting requests", "30 min", "Today 18:00", "Hide from map"]);
    await click(page, "Pause requests");
    await capture(page, "profile-requests-paused", ["Host availability", "Requests paused", "Accept requests"]);
    await click(page, "Discover");
    await capture(page, "discover-requests-paused", ["People available today", "Visible, requests paused", "Requests paused"]);

    const disputePage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    watchConsole(disputePage);
    await openDemoBooking(disputePage, "dispute");
    await click(disputePage, "Open guest details");
    await click(disputePage, "Report issue");
    await capture(disputePage, "booking-dispute", ["Issues", "Issue reported", "Escrow frozen", "Admin arbitration"]);

    const cancelPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    watchConsole(cancelPage);
    await openDemoBooking(cancelPage, "cancel");
    await click(cancelPage, "Open guest details");
    await click(cancelPage, "Cancel/refund");
    await capture(cancelPage, "booking-cancelled", ["Issues", "Cancelled before meeting", "Escrow refunded", "Early cancellation"]);

    const rejectPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    watchConsole(rejectPage);
    await openDemoBooking(rejectPage, "reject", false);
    await click(rejectPage, "Open guest details");
    await click(rejectPage, "Reject request");
    await capture(rejectPage, "booking-rejected", ["Issues", "Host rejected request", "Escrow refunded", "Choose another slot"]);

    const disconnectedPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    watchConsole(disconnectedPage);
    await openBookTime(disconnectedPage, "wallet-disconnected", "wallet=disconnected");
    await capture(disconnectedPage, "book-wallet-disconnected", ["Payment readiness", "Connect wallet to book", "Connect wallet"]);
    await click(disconnectedPage, "Connect wallet");
    await capture(disconnectedPage, "book-wallet-connected", ["Wallet ready", "Send request and hold TIME"]);

    const wrongNetworkPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    watchConsole(wrongNetworkPage);
    await openBookTime(wrongNetworkPage, "wrong-network", "network=ethereum");
    await capture(wrongNetworkPage, "book-wrong-network", ["Payment readiness", "Switch to BNB Smart Chain", "Ethereum"]);
    await click(wrongNetworkPage, "Switch network");
    await capture(wrongNetworkPage, "book-network-ready", ["BNB Smart Chain", "Wallet ready", "Send request and hold TIME"]);

    const lowBalancePage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    watchConsole(lowBalancePage);
    await openBookTime(lowBalancePage, "low-balance", "wallet=low");
    await capture(lowBalancePage, "book-low-balance", ["Payment readiness", "Not enough TIME", "Top up 20 TIME"]);
    await click(lowBalancePage, "Top up 20 TIME");
    await capture(lowBalancePage, "book-balance-ready", ["Wallet ready", "Send request and hold TIME"]);

    const noShowPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    watchConsole(noShowPage);
    await openDemoBooking(noShowPage, "no-show");
    await click(noShowPage, "Open guest details");
    await click(noShowPage, "No-show timeout");
    await capture(noShowPage, "booking-no-show", ["Issues", "No-show timeout", "Escrow moved to review", "Admin rules decide"]);

    const incomingRejectPage = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    watchConsole(incomingRejectPage);
    await openReadyApp(incomingRejectPage, "incoming-reject");
    await click(incomingRejectPage, "Bookings");
    await click(incomingRejectPage, "Reject incoming");
    await capture(incomingRejectPage, "host-incoming-rejected", ["Issues", "Incoming rejected", "Slot released", "No escrow moved"]);

    await click(page, "Wallet");
    await page.setViewportSize({ width: 1280, height: 720 });
    await capture(page, "desktop-wallet-shell", ["TIME balance", "Wallet"]);

    record("No console warnings/errors", consoleIssues.length === 0, consoleIssues.join("; "));
  } finally {
    await browser.close();
    if (serverProcess) serverProcess.kill("SIGTERM");
  }

  const passed = checks.every((item) => item.passed);
  const summary = {
    passed,
    baseUrl,
    screenshots: screenshots.map((item) => `screenshots/${item.filename}`),
    checks,
    gaps
  };

  await writeFile(path.join(outDir, "summary.json"), JSON.stringify(summary, null, 2));
  await writeFile(path.join(outDir, "index.html"), renderHtml(summary));

  if (!passed) {
    console.error(`Visual smoke failed. Report: ${path.join(outDir, "index.html")}`);
    console.error(gaps.map((gap) => `- ${gap}`).join("\n"));
    process.exit(1);
  }

  console.log(`Visual smoke passed. Report: ${path.join(outDir, "index.html")}`);
}

function renderHtml(summary) {
  const checkRows = summary.checks
    .map(
      (check) => `<tr class="${check.passed ? "pass" : "fail"}"><td>${check.passed ? "PASS" : "FAIL"}</td><td>${escapeHtml(
        check.name
      )}</td><td>${escapeHtml(check.detail || "")}</td></tr>`
    )
    .join("");
  const shotCards = screenshots
    .map(
      (shot) => `<figure><img src="screenshots/${shot.filename}" alt="${escapeHtml(shot.name)}"><figcaption>${escapeHtml(
        shot.name
      )}</figcaption></figure>`
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>MEETIME Visual QA</title>
  <style>
    body { margin: 0; padding: 24px; font-family: Inter, system-ui, sans-serif; color: #e8edf7; background: #080b12; }
    h1, h2 { margin: 0 0 12px; }
    .status { display: inline-flex; padding: 8px 12px; border-radius: 999px; font-weight: 800; background: ${
      summary.passed ? "#114534" : "#522020"
    }; color: ${summary.passed ? "#8af2c9" : "#ffadad"}; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; margin-top: 18px; }
    figure { margin: 0; padding: 10px; border: 1px solid rgba(255,255,255,.12); border-radius: 12px; background: rgba(255,255,255,.04); }
    img { width: 100%; display: block; border-radius: 8px; background: #111; }
    figcaption { margin-top: 8px; color: #aab4c5; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin: 18px 0 28px; font-size: 13px; }
    td, th { padding: 8px 10px; border-bottom: 1px solid rgba(255,255,255,.1); text-align: left; }
    tr.pass td:first-child { color: #8af2c9; font-weight: 800; }
    tr.fail td:first-child { color: #ffadad; font-weight: 800; }
  </style>
</head>
<body>
  <h1>MEETIME Visual QA</h1>
  <p class="status">${summary.passed ? "PASSED" : "FAILED"}</p>
  <p>Target: ${escapeHtml(summary.baseUrl)}</p>
  <h2>Checks</h2>
  <table><thead><tr><th>Status</th><th>Check</th><th>Detail</th></tr></thead><tbody>${checkRows}</tbody></table>
  <h2>Screenshots</h2>
  <div class="grid">${shotCards}</div>
</body>
</html>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
