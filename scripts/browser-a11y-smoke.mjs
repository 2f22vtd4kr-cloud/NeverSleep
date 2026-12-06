import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const baseURL = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({ headless: true });
const results = [];

async function audit(page, label) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  results.push({ label, violations: violations.map(({ id, impact, description, nodes }) => ({
    id, impact, description, nodes: nodes.map((node) => ({ target: node.target, summary: node.failureSummary })),
  })) });
  assert.equal(violations.length, 0, `${label}: axe found ${violations.length} WCAG A/AA violation(s): ${violations.map((v) => v.id).join(", ")}`);
}

async function noHorizontalOverflow(page, label) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  assert.ok(dimensions.document <= dimensions.viewport + 1 && dimensions.body <= dimensions.viewport + 1,
    `${label}: horizontal overflow ${JSON.stringify(dimensions)}`);
}

try {
  await mkdir("artifacts", { recursive: true });

  // Desktop: feed, filters, details, keyboard dismissal and focus restoration.
  const desktopContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const desktop = await desktopContext.newPage();
  await desktop.goto(baseURL, { waitUntil: "domcontentloaded" });
  await desktop.locator(".event-row").first().waitFor();
  await noHorizontalOverflow(desktop, "desktop default");
  await audit(desktop, "desktop default");
  await desktop.screenshot({ path: "artifacts/desktop-default.png", fullPage: true });

  const filter = desktop.getByRole("button", { name: /Filter/ });
  const controlledId = await filter.getAttribute("aria-controls");
  assert.ok(controlledId, "filter disclosure must identify its controlled panel");
  const filterPanel = desktop.locator(`[id="${controlledId}"]`);
  assert.ok(await filterPanel.count(), "filter disclosure target must remain mounted while collapsed");
  assert.equal(await filterPanel.isVisible(), false, "filter options should start collapsed");
  await filter.click();
  assert.equal(await filterPanel.isVisible(), true, "filter options should open");
  await filter.click();

  const firstEvent = desktop.locator(".event-row").first();
  await firstEvent.click();
  await desktop.locator(".detail-panel").waitFor();
  await desktop.keyboard.press("Escape");
  assert.equal(await firstEvent.evaluate((node) => document.activeElement === node), true,
    "desktop Escape should close details and restore focus to the selected feed row");

  // Mobile: modal feed drawer, detail sheet, inert background and focus restoration.
  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mobile = await mobileContext.newPage();
  await mobile.goto(baseURL, { waitUntil: "domcontentloaded" });
  await mobile.locator(".event-row").first().waitFor();
  const closedFeed = mobile.locator("#activity-feed");
  assert.equal(await closedFeed.evaluate((node) => getComputedStyle(node).visibility), "hidden",
    "the closed full-screen activity view must be visually hidden");
  assert.equal(await closedFeed.evaluate((node) => node.inert), true,
    "the closed activity view must be inert");
  await noHorizontalOverflow(mobile, "mobile default");
  await audit(mobile, "mobile default");
  await mobile.screenshot({ path: "artifacts/mobile-default.png", fullPage: true });

  const feedToggle = mobile.locator(".mobile-feed-toggle");
  assert.equal(await feedToggle.isVisible(), true, "mobile feed toggle should be visible");
  await feedToggle.click();
  const feedDialog = mobile.locator("#activity-feed[role='dialog'][aria-modal='true']");
  await feedDialog.waitFor();
  assert.equal(await feedDialog.evaluate((node) => getComputedStyle(node).visibility), "visible",
    "opening the activity view must reveal the full-screen panel");
  assert.equal(await mobile.locator(".feed-close").evaluate((node) => document.activeElement === node), true,
    "opening the mobile feed should move focus into the drawer");
  await mobile.locator(".feed-close").focus();
  await mobile.keyboard.press("Shift+Tab");
  assert.equal(await feedDialog.evaluate((dialog) => dialog.contains(document.activeElement)), true,
    "Shift+Tab from the first mobile feed control must wrap inside the modal");
  await mobile.keyboard.press("Tab");
  assert.equal(await mobile.locator(".feed-close").evaluate((node) => document.activeElement === node), true,
    "Tab from the last mobile feed control must wrap to the first control");
  await audit(mobile, "mobile feed dialog");
  await mobile.keyboard.press("Escape");
  assert.equal(await feedToggle.evaluate((node) => document.activeElement === node), true,
    "closing the mobile feed should restore focus to its toggle");

  await feedToggle.click();
  await mobile.locator(".event-row").first().click();
  const detailDialog = mobile.locator(".detail-panel[role='dialog'][aria-modal='true']");
  await detailDialog.waitFor();
  assert.equal(await mobile.locator(".main-stage").getAttribute("inert") !== null, true,
    "the background stage must be inert while the detail sheet is open");
  assert.equal(await mobile.locator("#event-detail-title").evaluate((node) => document.activeElement === node), true,
    "opening mobile details should focus the event heading");
  await noHorizontalOverflow(mobile, "mobile detail sheet");
  const detailClose = mobile.locator(".close-detail");
  await detailClose.focus();
  await mobile.keyboard.press("Shift+Tab");
  assert.equal(await detailDialog.evaluate((dialog) => dialog.contains(document.activeElement)), true,
    "Shift+Tab from the first mobile detail control must wrap inside the modal");
  await mobile.keyboard.press("Tab");
  assert.equal(await detailClose.evaluate((node) => document.activeElement === node), true,
    "Tab from the last mobile detail control must wrap to the first control");
  await audit(mobile, "mobile detail dialog");
  await mobile.screenshot({ path: "artifacts/mobile-detail.png", fullPage: true });
  await mobile.keyboard.press("Escape");
  assert.equal(await feedToggle.evaluate((node) => document.activeElement === node), true,
    "closing details opened from the feed should restore focus to the mobile feed toggle");

  console.log(JSON.stringify({ status: "passed", results }, null, 2));
} catch (error) {
  console.error(JSON.stringify({ status: "failed", results }, null, 2));
  throw error;
} finally {
  await browser.close();
}
