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

async function assertNoIdleEmerald(page, label) {
  const idleRows = await page.locator(".event-row.is-emerald:not(.is-new)").evaluateAll((nodes) => nodes.map((node) => ({
    background: getComputedStyle(node).backgroundColor,
    backgroundImage: getComputedStyle(node).backgroundImage,
    border: getComputedStyle(node).borderTopColor,
    symbol: getComputedStyle(node.querySelector(".event-symbol")).backgroundColor,
    symbolShadow: getComputedStyle(node.querySelector(".event-symbol")).boxShadow,
  })));
  if (idleRows.length) {
    const normalRow = page.locator(".event-row:not(.is-emerald)").first();
    if (await normalRow.count()) {
      const baseline = await normalRow.evaluate((node) => ({
        background: getComputedStyle(node).backgroundColor,
        border: getComputedStyle(node).borderTopColor,
      }));
      for (const row of idleRows) {
        assert.equal(row.backgroundImage, "none", `${label}: qualifying event cards must not have a permanent coloured gradient`);
        assert.equal(row.background, baseline.background, `${label}: qualifying event cards must use the same neutral glass surface`);
        assert.equal(row.border, baseline.border, `${label}: qualifying event cards must not have a green border at rest`);
        assert.equal(row.symbolShadow, "none", `${label}: no idle emerald dot glow`);
        assert.notEqual(row.symbol, "rgb(28, 157, 105)", `${label}: no idle green event dot`);
      }
    }
  }
  const fills = await page.locator(".marker-shape > circle:not(.marker-selection-ring)").evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).fill));
  assert.ok(!fills.includes("rgb(21, 155, 101)"), `${label}: no persistent green globe marker fill`);
  const markerFilters = await page.locator(".map-marker .marker-shape").evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).filter));
  assert.ok(!markerFilters.some((filter) => filter.includes("27, 179, 115")), `${label}: no green globe marker glow`);
}

async function captureVisualVariants(page, prefix) {
  await page.addStyleTag({ content: `
    .atmosphere-layer,.app-shell,.globe-panel,.globe-ocean,.globe-glass-reflection,.feed-panel,.event-row,.insight-card,.stage-heading,.stage-heading h1,.stage-heading p,.stage-note { transition:none !important; }
    .event-ticker-track { animation:none !important; }
  ` });
  await page.locator(".globe-glass-reflection").waitFor();
  for (const phase of ["dawn", "day", "dusk", "night"]) {
    await page.evaluate((mode) => document.querySelector(".app-shell")?.setAttribute("data-time-mode", mode), phase);
    // The app's React effect requests this after real solarPhase changes; the test
    // forces the data attribute directly, so explicitly request the same one-shot resample.
    await page.locator(".globe-glass-reflection").evaluate((node) => node.dispatchEvent(new Event("glass-measure")));
    const expectedGlassTone = phase === "night" ? "dark" : "light";
    await page.waitForFunction((tone) => {
      const controls = [...document.querySelectorAll(".feed-tools .filter-toggle[data-glass-host], .globe-toolbar .glass-control[data-glass-host]")]
        .filter((node) => node.getClientRects().length > 0);
      return controls.length > 0 && controls.every((node) => node.getAttribute("data-glass-tone") === tone);
    }, expectedGlassTone, { timeout: 8000 });
    await noHorizontalOverflow(page, `${prefix} ${phase}`);
    await assertNoIdleEmerald(page, `${prefix} ${phase} resting state`);
    await audit(page, `${prefix} ${phase}`);
    await page.screenshot({ path: `artifacts/${prefix}-${phase}.png`, fullPage: false });
  }
  const lensClip = await page.locator(".globe-glass-reflection").evaluate((node) => getComputedStyle(node).overflow);
  assert.equal(lensClip, "hidden", `${prefix}: sampled canvas must be clipped to the circular globe surface`);
  for (const variant of ["soft", "deep"]) {
    await page.locator(".globe-glass-reflection").evaluate((node, value) => node.setAttribute("data-glass-variant", value), variant);
    await page.locator(".globe-glass-reflection").evaluate((node) => node.dispatchEvent(new Event("glass-measure")));
    await page.waitForTimeout(70);
    await page.screenshot({ path: `artifacts/${prefix}-globe-${variant}.png`, fullPage: false });
  }
  await page.locator(".globe-glass-reflection").evaluate((node) => node.setAttribute("data-glass-variant", "deep"));
  await page.evaluate(() => document.querySelector(".app-shell")?.setAttribute("data-time-mode", "day"));
}

async function captureResponseVariants(page, prefix) {
  // Use a disposable DOM fixture: directly mutating a React-owned event row is
  // immediately reconciled away and does not exercise the arrival selectors.
  for (const variant of ["soft", "deep"]) {
    const fixtureId = `response-fixture-${prefix}-${variant}`;
    const styles = await page.evaluate(({ fixtureId, variant }) => {
      const host = document.querySelector(".app-shell");
      if (!host) throw new Error("app shell missing for arrival fixture");
      const node = document.createElement("button");
      node.id = fixtureId;
      node.type = "button";
      node.setAttribute("aria-hidden", "true");
      node.tabIndex = -1;
      node.className = "event-row is-emerald is-new";
      node.setAttribute("data-fresh-rank", "1");
      node.setAttribute("data-response-variant", variant);
      node.style.cssText = "position:fixed;left:24px;bottom:24px;width:340px;height:84px;z-index:9999;display:flex;align-items:center;padding:18px;pointer-events:none;--arrival-strength:" + (variant === "deep" ? ".95" : ".45");
      node.textContent = variant === "deep" ? "Deep glass arrival response" : "Soft glass arrival response";
      host.appendChild(node);
      const before = getComputedStyle(node, "::before");
      const after = getComputedStyle(node, "::after");
      return { animationName: before.animationName, filter: before.filter, content: before.content, afterAnimation: after.animationName };
    }, { fixtureId, variant });
    assert.equal(styles.animationName, "event-glass-wave", `${prefix} ${variant}: qualifying arrival must use the one-shot green glass wave`);
    assert.notEqual(styles.content, "none", `${prefix} ${variant}: wave pseudo-element must be present`);
    assert.equal(styles.filter, variant === "deep" ? "blur(4px)" : "blur(9px)", `${prefix} ${variant}: response depth must match selected variant`);
    await page.screenshot({ path: `artifacts/${prefix}-response-${variant}.png`, fullPage: false });
    await page.locator(`#${fixtureId}`).evaluate((node) => node.remove());
  }
}

try {
  await mkdir("artifacts", { recursive: true });

  // Desktop: feed, filters, details, keyboard dismissal and focus restoration.
  const desktopContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
  const desktop = await desktopContext.newPage();
  await desktop.goto(baseURL, { waitUntil: "domcontentloaded" });
  await desktop.locator(".event-row").first().waitFor();
  await noHorizontalOverflow(desktop, "desktop default");
  await audit(desktop, "desktop default");
  await desktop.screenshot({ path: "artifacts/desktop-default.png", fullPage: true });
  await assertNoIdleEmerald(desktop, "desktop resting state");
  await captureVisualVariants(desktop, "desktop-visual");
  await captureResponseVariants(desktop, "desktop");
  for (const [width, height] of [[1024, 768], [1280, 800], [1366, 768], [1440, 900], [1920, 1080]]) {
    await desktop.setViewportSize({ width, height });
    await noHorizontalOverflow(desktop, `desktop ${width}x${height}`);
  }
  await desktop.setViewportSize({ width: 1440, height: 900 });

  // Observatory: modal semantics, background isolation, scroll locking and focus restoration.
  const insightButton = desktop.getByRole("button", { name: "Open Most active event category details" });
  await insightButton.click();
  const insightDialog = desktop.getByRole("dialog", { name: "Most active event category" });
  await insightDialog.waitFor();
  assert.equal(await desktop.locator("body").evaluate((node) => node.style.overflow), "hidden",
    "opening an Observatory dialog must lock background scrolling");
  assert.equal(await desktop.locator(".observatory-heading").evaluate((node) => node.inert), true,
    "the Observatory background must be inert while its dialog is open");
  await noHorizontalOverflow(desktop, "desktop Observatory dialog");
  await audit(desktop, "desktop Observatory dialog");
  await desktop.screenshot({ path: "artifacts/desktop-observatory-dialog.png", fullPage: false });
  await desktop.keyboard.press("Escape");
  await insightDialog.waitFor({ state: "detached" });
  await desktop.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Open Most active event category details");

  // Drag only the non-interactive glass surface; the native glass pull releases an impulse to its neighbours.
  const dragSurface = desktop.locator(".insight-card h3").first();
  // On desktop the supporting content follows the sticky globe in document flow.
  // Align the Observatory inside the strip below the globe before sending pointer input.
  await dragSurface.evaluate((node) => node.scrollIntoView({ block: "end", behavior: "instant" }));
  await desktop.waitForTimeout(120);
  const dragBox = await dragSurface.boundingBox();
  assert.ok(dragBox, "Observatory drag surface must be measurable");
  const dragPoint = { x: dragBox.x + dragBox.width / 2, y: dragBox.y + dragBox.height / 2 };
  const dragDiagnostics = await desktop.evaluate(({ x, y }) => {
    const target = document.elementFromPoint(x, y);
    const shell = target?.closest(".insight-card-shell");
    const interactive = shell ? [...shell.querySelectorAll("button, a, input, summary, [data-no-drag]")].some((node) => {
      const rect = node.getBoundingClientRect();
      return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    }) : null;
    window.__observatoryPointerTrace = [];
    for (const type of ["pointerdown", "pointermove", "pointerup"]) {
      window.addEventListener(type, (event) => window.__observatoryPointerTrace.push({
        type, pointerType: event.pointerType, pointerId: event.pointerId,
      }), true);
    }
    return { reduceMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
      target: target?.tagName, shellId: shell?.getAttribute("data-widget-id"), interactive };
  }, dragPoint);
  console.log("Observatory drag diagnostics", JSON.stringify(dragDiagnostics));
  assert.ok(dragDiagnostics.shellId, "drag coordinates must land inside the visible Observatory glass card, not behind the sticky globe");
  assert.equal(dragDiagnostics.interactive, false, "drag must start on the non-interactive glass surface");
  await desktop.mouse.move(dragPoint.x, dragPoint.y);
  await desktop.mouse.down();
  // Give the browser a real pointer-move interval between samples; the glass
  // surface may retarget the pointer, while the Observatory listens at window capture.
  await desktop.waitForTimeout(45);
  await desktop.mouse.move(dragPoint.x + 18, dragPoint.y + 6, { steps: 3, delay: 35 });
  await desktop.mouse.move(dragPoint.x + 42, dragPoint.y + 14, { steps: 3, delay: 35 });
  await desktop.waitForTimeout(45);
  await desktop.mouse.up();
  await desktop.waitForFunction(() => {
    const trace = window.__observatoryPointerTrace ?? [];
    return trace.some((event) => event.type === "pointerdown") &&
      trace.some((event) => event.type === "pointermove") &&
      trace.some((event) => event.type === "pointerup");
  }, null, { timeout: 8000 });
  const pointerTrace = await desktop.evaluate(() => window.__observatoryPointerTrace);
  console.log("Observatory pointer trace", JSON.stringify(pointerTrace));
  await desktop.waitForFunction(() => document.querySelectorAll(".insight-card-shell.is-impulsed").length === 3, null, { timeout: 8000 });

  const filter = desktop.getByRole("button", { name: /Filter/ });
  const controlledId = await filter.getAttribute("aria-controls");
  assert.ok(controlledId, "filter disclosure must identify its controlled panel");
  const filterPanel = desktop.locator(`[id="${controlledId}"]`);
  assert.ok(await filterPanel.count(), "filter disclosure target must remain mounted while collapsed");
  assert.equal(await filterPanel.isVisible(), false, "filter options should start collapsed");
  // The globe is intentionally sticky; place feed controls in the visible strip below it
  // instead of allowing Playwright's default top alignment to scroll them underneath the globe.
  await filter.evaluate((node) => node.scrollIntoView({ block: "end", behavior: "instant" }));
  await desktop.waitForTimeout(120);
  const filterBox = await filter.boundingBox();
  const globeBox = await desktop.locator(".globe-panel").boundingBox();
  assert.ok(filterBox && globeBox && filterBox.y >= globeBox.y + globeBox.height,
    "desktop feed controls must be reachable below the sticky globe");
  await filter.focus();
  await desktop.keyboard.press("Enter");
  assert.equal(await filterPanel.isVisible(), true, "filter options should open");
  await desktop.keyboard.press("Enter");

  const firstEvent = desktop.locator(".event-row:visible").first();
  await firstEvent.evaluate((node) => node.scrollIntoView({ block: "end", behavior: "instant" }));
  await desktop.waitForTimeout(120);
  await firstEvent.focus();
  await desktop.keyboard.press("Enter");
  await desktop.locator(".detail-panel").waitFor();
  await desktop.keyboard.press("Escape");
  assert.equal(await firstEvent.evaluate((node) => document.activeElement === node), true,
    "desktop Escape should close details and restore focus to the selected feed row");

  // Mobile: inline two-row feed below a sticky globe, detail sheet and focus restoration.
  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "no-preference" });
  const mobile = await mobileContext.newPage();
  await mobile.goto(baseURL, { waitUntil: "domcontentloaded" });
  await mobile.locator(".event-row").first().waitFor({ state: "attached" });
  const globeViewport = mobile.locator(".globe-panel");
  const supportingScroll = mobile.locator(".supporting-scroll");
  const globeViewportBox = await globeViewport.boundingBox();
  const supportingScrollBox = await supportingScroll.boundingBox();
  assert.ok(globeViewportBox && supportingScrollBox &&
    supportingScrollBox.y >= globeViewportBox.y + globeViewportBox.height - 1,
    "mobile supporting content must occupy a separate row below the globe");
  const globeTopBeforeScroll = await globeViewport.evaluate((node) => node.getBoundingClientRect().top);
  await supportingScroll.evaluate((node) => { node.scrollTop = node.scrollHeight; });
  await mobile.waitForTimeout(80);
  const globeTopAfterScroll = await globeViewport.evaluate((node) => node.getBoundingClientRect().top);
  assert.ok(Math.abs(globeTopAfterScroll - globeTopBeforeScroll) <= 1,
    "scrolling activity and Observatory content must not move or cover the globe");
  assert.ok(await supportingScroll.evaluate((node) => node.scrollHeight > node.clientHeight),
    "supporting content must scroll inside its own viewport");
  await supportingScroll.evaluate((node) => { node.scrollTop = 0; });
  const inlineFeed = mobile.locator("#activity-feed");
  assert.equal(await inlineFeed.isVisible(), true,
    "the activity feed must be visible inline beneath the globe");
  assert.equal(await inlineFeed.evaluate((node) => node.inert), false,
    "the inline activity feed must remain available to assistive technology");
  const feedRows = await mobile.locator(".event-items").evaluate((node) =>
    getComputedStyle(node).gridTemplateRows.trim().split(/\s+/).length);
  assert.equal(feedRows, 2, "mobile activity cards must be arranged in two rows");
  await noHorizontalOverflow(mobile, "mobile default");
  await audit(mobile, "mobile default");
  await mobile.screenshot({ path: "artifacts/mobile-default.png", fullPage: false });
  await assertNoIdleEmerald(mobile, "mobile resting state");
  await captureVisualVariants(mobile, "mobile-visual");
  await captureResponseVariants(mobile, "mobile");
  for (const width of [320, 360, 375, 393, 430]) {
    await mobile.setViewportSize({ width, height: 844 });
    await noHorizontalOverflow(mobile, `mobile ${width}x844`);
  }
  await mobile.setViewportSize({ width: 390, height: 844 });
  await mobile.locator(".event-row").first().scrollIntoViewIfNeeded();
  const globeTop = await mobile.locator(".globe-panel").evaluate((node) => Math.round(node.getBoundingClientRect().top));
  assert.ok(globeTop <= 8, `mobile globe must remain sticky while the feed scrolls; top was ${globeTop}px`);
  await mobile.locator(".observatory").scrollIntoViewIfNeeded();
  await mobile.screenshot({ path: "artifacts/mobile-observatory-grid.png", fullPage: false });

  // Touch users can open, inspect and dismiss the Observatory without navigating away.
  const mobileInsightButton = mobile.getByRole("button", { name: "Open Most active event category details" });
  await mobileInsightButton.tap();
  const mobileInsightDialog = mobile.getByRole("dialog", { name: "Most active event category" });
  await mobileInsightDialog.waitFor();
  assert.equal(await mobile.locator("body").evaluate((node) => node.style.overflow), "hidden",
    "mobile Observatory dialogs must lock background scrolling");
  assert.equal(await mobile.locator(".observatory-heading").evaluate((node) => node.inert), true,
    "mobile Observatory dialogs must isolate the background");
  await noHorizontalOverflow(mobile, "mobile Observatory dialog");
  await audit(mobile, "mobile Observatory dialog");
  await mobile.screenshot({ path: "artifacts/mobile-observatory-dialog.png", fullPage: false });
  await mobile.keyboard.press("Escape");
  await mobileInsightDialog.waitFor({ state: "detached" });
  await mobile.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Open Most active event category details");

  // Emulate a real touch sequence on the glass surface (not a synthetic click).
  const touchSurface = mobile.locator(".insight-card h3").first();
  await touchSurface.scrollIntoViewIfNeeded();
  const touchBox = await touchSurface.boundingBox();
  assert.ok(touchBox, "mobile Observatory drag surface must be measurable");
  const touchSession = await mobileContext.newCDPSession(mobile);
  const touchX = touchBox.x + touchBox.width / 2;
  const touchY = touchBox.y + touchBox.height / 2;
  await touchSession.send("Input.dispatchTouchEvent", {
    type: "touchStart", touchPoints: [{ id: 1, x: touchX, y: touchY, radiusX: 4, radiusY: 4, force: 1 }],
  });
  await touchSession.send("Input.dispatchTouchEvent", {
    type: "touchMove", touchPoints: [{ id: 1, x: touchX + 34, y: touchY + 6, radiusX: 4, radiusY: 4, force: 1 }],
  });
  await touchSession.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await mobile.waitForFunction(() => document.querySelectorAll(".insight-card-shell.is-impulsed").length === 3, null, { timeout: 8000 });
  await mobile.screenshot({ path: "artifacts/mobile-observatory-release.png", fullPage: false });
  await touchSession.detach();

  // Selecting a visible inline feed item opens the compact detail sheet over the globe.
  const mobileEvent = mobile.locator(".event-row:visible").first();
  await mobileEvent.click();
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
  await mobile.screenshot({ path: "artifacts/mobile-detail.png", fullPage: false });
  await mobile.keyboard.press("Escape");
  assert.equal(await mobileEvent.evaluate((node) => document.activeElement === node), true,
    "closing mobile details should restore focus to the selected inline feed row");

  // Reduced-motion preference suppresses the coordinated release impulse.
  const reducedContext = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
  });
  const reduced = await reducedContext.newPage();
  await reduced.goto(baseURL, { waitUntil: "domcontentloaded" });
  const reducedSurface = reduced.locator(".insight-card h3").first();
  await reducedSurface.waitFor();
  await reduced.waitForTimeout(80);
  const reducedBox = await reducedSurface.boundingBox();
  assert.ok(reducedBox, "reduced-motion glass surface must be measurable");
  await reduced.mouse.move(reducedBox.x + reducedBox.width / 2, reducedBox.y + reducedBox.height / 2);
  await reduced.mouse.down();
  await reduced.mouse.move(reducedBox.x + reducedBox.width / 2 + 34, reducedBox.y + reducedBox.height / 2 + 8, { steps: 4 });
  await reduced.mouse.up();
  await reduced.waitForTimeout(80);
  assert.equal(await reduced.locator(".insight-card-shell.is-impulsed").count(), 0,
    "reduced motion must suppress neighbouring widget impulses");
  const reducedWave = await reduced.evaluate(() => {
    const node = document.createElement("button");
    node.className = "event-row is-emerald is-new";
    node.setAttribute("data-response-variant", "deep");
    node.setAttribute("data-fresh-rank", "1");
    node.style.cssText = "position:fixed;left:24px;bottom:24px;width:320px;height:80px;--arrival-strength:.95";
    document.querySelector(".app-shell")?.appendChild(node);
    const animationName = getComputedStyle(node, "::before").animationName;
    node.remove();
    return animationName;
  });
  assert.equal(reducedWave, "none", "reduced motion must suppress the emerald glass wave");
  await reducedContext.close();

  console.log(JSON.stringify({ status: "passed", results }, null, 2));
} catch (error) {
  console.error(JSON.stringify({ status: "failed", results }, null, 2));
  throw error;
} finally {
  await browser.close();
}
