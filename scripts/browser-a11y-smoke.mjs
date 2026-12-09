import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { CANONICAL_DEMO_EVENTS } from "../tests/fixtures/canonical-events.ts";
import { deriveDedupeKey } from "../lib/event-schema.ts";

const baseURL = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}) });
const results = [];
const browserNow = new Date("2026-12-08T03:00:00Z").valueOf();

/** A deterministic API response keeps browser QA independent of DATABASE_URL and live providers. */
async function installEventFixtures(context) {
  const events = CANONICAL_DEMO_EVENTS.map((fixture, index) => {
    const firstSeenAt = new Date(browserNow - (index + 1) * 12_000).toISOString();
    const detectedAt = new Date(browserNow - (index + 1) * 12_000 - 2_000).toISOString();
    const event = structuredClone(fixture);
    event.origin = "pipeline";
    event.analysis = null;
    if (event.location?.coordinates) event.location.coordinates.provenance = "geocoded";
    event.firstSeenAt = firstSeenAt;
    event.detectedAt = detectedAt;
    event.expiresAt = new Date(Date.parse(firstSeenAt) + 60_000).toISOString();
    event.sources = fixture.sources.map((source) => ({
      ...source, sourceType: "official_company", url: `https://news.example.com/${fixture.id}`,
      publisher: "QA source", retrievedAt: detectedAt,
    }));
    event.dedupeKey = deriveDedupeKey(event);
    return event;
  });
  await context.route("**/api/events", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      apiVersion: 1, schemaVersion: 1, generatedAt: new Date(browserNow).toISOString(),
      liveWindowMs: 60_000, live: true, store: { status: "available" }, events,
    }),
  }));
}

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
    symbol: getComputedStyle(node.querySelector(".event-symbol")).backgroundColor,
    symbolShadow: getComputedStyle(node.querySelector(".event-symbol")).boxShadow,
  })));
  if (idleRows.length) {
    for (const row of idleRows) {
      assert.equal(row.backgroundImage, "none", `${label}: no permanent animated gradient on resting event cards`);
      assert.equal(row.symbolShadow, "none", `${label}: no idle emerald dot glow`);
      assert.notEqual(row.symbol, "rgb(28, 157, 105)", `${label}: no idle green event dot`);
    }
  }
  const fills = await page.locator(".marker-shape > circle:not(.marker-selection-ring)").evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).fill));
  assert.ok(!fills.includes("rgb(21, 155, 101)"), `${label}: no persistent green globe marker fill`);
  const markerFilters = await page.locator(".map-marker .marker-shape").evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).filter));
  assert.ok(!markerFilters.some((filter) => filter.includes("27, 179, 115")), `${label}: no green globe marker glow`);
}

async function captureVisualVariants(page, prefix) {
  const originalMode = await page.locator(".app-shell").getAttribute("data-time-mode") ?? "day";
  const originalTheme = await page.locator(".app-shell").getAttribute("data-theme") ?? "light";
  await page.addStyleTag({ content: `
    *,*::before,*::after { transition:none !important; }
    .atmosphere-layer,.app-shell,.globe-panel,.globe-canvas,.globe-footer,.globe-land-side,.globe-land-face,.globe-ocean,.feed-panel,.event-row,.insight-card,.insight-modal,.stage-heading,.stage-heading h1,.stage-heading p,.stage-note,.activity-pulse,.map-key,.detail-panel,.key-control,.filter-toggle,.search-field,.search-field input,.brand-home-wordmark { transition:none !important; }
    .app-shell .insight-live-card,.app-shell .insight-live-card * { transition:none !important; }
    .app-shell .atmosphere-layer,.app-shell[data-time-mode] .brand-home-wordmark { transition:none !important; }
    .brand-home-eye,.brand-home-wordmark { animation:none !important; }
    .brand-home-eye { opacity:1 !important; transform:translateY(-50%) !important; }
    .brand-home-wordmark { opacity:0 !important; transform:translateY(-50%) !important; }
    .event-ticker-track { animation:none !important; }
  ` });
  // The globe is intentionally flat now: no sampled lens, blur overlay or backdrop filter.
  assert.equal(await page.locator(".globe-glass-reflection").count(), 0, `${prefix}: sampled Liquid Glass lens must not mount`);
  assert.equal(await page.locator(".globe-depth-blur").count(), 0, `${prefix}: globe blur overlay must not mount`);
  const panel = page.locator(".globe-panel");
  await page.locator(".globe-land-face").waitFor({ state: "visible" });
  assert.ok((await page.locator(".globe-land-face").getAttribute("d"))?.length > 1000, "continuous land silhouette must be present");
  assert.equal(await page.locator(".globe-dots").count(), 0, "pointillist globe canvas must be removed");
  assert.equal(await page.locator(".insight-card-top").count(), 0, "widget eyebrow and ordinal row must be removed");
  assert.equal(await page.locator(".insight-live-card h3").count(), 4, "each live metric card must identify its underlying fact");

  assert.equal(await panel.evaluate((node) => getComputedStyle(node).backdropFilter), "none",
    `${prefix}: globe panel must not apply backdrop filtering`);
  assert.equal(await panel.evaluate((node) => getComputedStyle(node, "::after").backdropFilter), "none",
    `${prefix}: globe panel pseudo-layer must not apply backdrop filtering`);
  const keyHost = page.locator(".key-control.lg-button");
  const filterGlass = page.locator(".filter-toggle.lg-button");
  assert.equal(await keyHost.count(), 1, "Key must use Glisse's native glass Button");
  assert.equal(await filterGlass.count(), 1, "Filter must use the same Glisse glass Button implementation");
  const [filterBackdrop, keyBackdrop] = await Promise.all([
    filterGlass.evaluate((node) => getComputedStyle(node).backdropFilter),
    keyHost.evaluate((node) => getComputedStyle(node).backdropFilter),
  ]);
  const opticalMaterial = (value) => value.replace(/\s*url\([^)]*\)/g, "").trim();
  assert.equal(opticalMaterial(filterBackdrop), opticalMaterial(keyBackdrop),
    "Key and Filter must share the same low-cost blur/saturation material; only Key may add its registered Glisse backdrop sampler");
  const originalKeyClass = await keyHost.getAttribute("class");
  const originalFilterClass = await filterGlass.getAttribute("class");
  await keyHost.evaluate((node) => node.classList.add("is-active"));
  await filterGlass.evaluate((node) => node.classList.add("active"));
  assert.equal(await filterGlass.evaluate((node) => getComputedStyle(node).backgroundColor),
    await keyHost.evaluate((node) => getComputedStyle(node).backgroundColor),
    "Key and Filter must retain the same glass fill when active");
  await keyHost.evaluate((node, value) => node.setAttribute("class", value), originalKeyClass);
  await filterGlass.evaluate((node, value) => node.setAttribute("class", value), originalFilterClass);
  assert.ok(!(await keyHost.evaluate((node) => getComputedStyle(node).transitionProperty))
    .split(",").map((value) => value.trim()).includes("color"),
    "Key label must consume the interpolated solar ink without a second colour transition");
  assert.ok(!(await filterGlass.evaluate((node) => getComputedStyle(node).transitionProperty))
    .split(",").map((value) => value.trim()).includes("color"),
    "Filter label must consume the interpolated solar ink without a second colour transition");
  assert.ok(await page.locator(".globe-scene[data-glisse-backdrop]").count(), "the globe scene must be the marked refraction backdrop");
  assert.equal(await page.locator(".map-key.lg-glass").count(), 1, "the map legend must use Glisse Glass");
  const cityDots = page.locator(".night-city-lights .city-light-dot");
  assert.ok(await cityDots.count() >= 20, "a broad set of projected decorative city dots must exist on the globe");
  const cityDotState = await cityDots.evaluateAll((nodes) => nodes.map((node) => ({
    tag: node.tagName.toLowerCase(),
    fill: getComputedStyle(node).fill,
    radius: Number(node.getAttribute("r")),
  })));
  assert.ok(cityDotState.every((city) => city.tag === "circle" && city.fill === "rgb(255, 255, 255)"),
    "city illumination must use single white dots rather than event-like multi-ring markers");
  assert.ok(new Set(cityDotState.map((city) => city.radius)).size > 1,
    "metropolitan scale must be communicated through varied city-dot sizes");
  for (const phase of ["dawn", "day", "dusk", "night"]) {
    await page.evaluate((mode) => { const shell = document.querySelector(".app-shell"); shell?.setAttribute("data-time-mode", mode); shell?.setAttribute("data-theme", mode === "night" ? "dark" : "light"); }, phase);
    const solarInk = await page.locator(".app-shell").evaluate((node) => getComputedStyle(node).color);
    for (const selector of [".key-control", ".filter-toggle", ".search-field input"]) {
      assert.equal(await page.locator(selector).evaluate((node) => getComputedStyle(node).color), solarInk,
        `${phase}: ${selector} must inherit the current solar ink token`);
    }
    assert.equal(
      await page.locator(".night-city-lights").evaluate((node) => getComputedStyle(node).opacity),
      phase === "night" ? "1" : "0",
      "city lights must be visible only during the night phase",
    );
    if (phase === "night") {
      const keyInk = await keyHost.evaluate((node) => getComputedStyle(node).color);
      const shellInk = await page.locator(".app-shell").evaluate((node) => getComputedStyle(node).getPropertyValue("--ink").trim());
      assert.equal(keyInk, shellInk, "Key text must inherit the shared solar ink directly, without a second lagging transition");
      const wordmarkFilter = await page.locator(".brand-home-wordmark").evaluate((node) => getComputedStyle(node).filter);
      assert.match(wordmarkFilter, /invert/, "the wordmark must switch to a light treatment in night mode");
      assert.equal(await page.locator(".globe-panel").evaluate((node) => getComputedStyle(node).backgroundColor), "rgb(24, 36, 59)", "night globe panel must resolve to one uniform night surface");
      assert.equal(await page.locator(".globe-canvas").evaluate((node) => getComputedStyle(node).backgroundColor), "rgb(24, 36, 59)", "night globe canvas must share the same uniform night surface");
    }
    await noHorizontalOverflow(page, `${prefix} ${phase}`);
    await assertNoIdleEmerald(page, `${prefix} ${phase} resting state`);
    await audit(page, `${prefix} ${phase}`);
    await page.screenshot({ path: `artifacts/${prefix}-${phase}.png`, fullPage: false });
  }
  await page.evaluate(({ mode, theme }) => { const shell = document.querySelector(".app-shell"); shell?.setAttribute("data-time-mode", mode); shell?.setAttribute("data-theme", theme); }, { mode: originalMode, theme: originalTheme });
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
      node.insertAdjacentHTML("afterbegin", '<span class="event-arrival-bloom"></span><span class="event-arrival-rim"></span>');
      host.appendChild(node);
      const before = getComputedStyle(node, "::before");
      const after = getComputedStyle(node, "::after");
      return { animationName: before.animationName, filter: before.filter, content: before.content, afterAnimation: after.animationName,
        bloomAnimation: getComputedStyle(node.querySelector(".event-arrival-bloom"))?.animationName,
        rimAnimation: getComputedStyle(node.querySelector(".event-arrival-rim"))?.animationName };
    }, { fixtureId, variant });
    assert.equal(styles.animationName, "event-green-arrival", `${prefix} ${variant}: qualifying arrival must use the one-shot green light wave`);
    assert.notEqual(styles.content, "none", `${prefix} ${variant}: wave pseudo-element must be present`);
    assert.equal(styles.filter, "none", `${prefix} ${variant}: arrival response must not run a costly backdrop blur filter`);
    assert.equal(styles.bloomAnimation, "event-arrival-bloom", `${prefix} ${variant}: arrival bloom must run once`);
    assert.equal(styles.rimAnimation, "event-rim-travel", `${prefix} ${variant}: highlight must travel the rounded card rim`);
    assert.equal(styles.afterAnimation, "none", `${prefix} ${variant}: green priority arrivals must not also receive the blue sweep`);
    await page.screenshot({ path: `artifacts/${prefix}-response-${variant}.png`, fullPage: false });
    await page.locator(`#${fixtureId}`).evaluate((node) => node.remove());
  }
}

try {
  await mkdir("artifacts", { recursive: true });

  // Desktop: feed, filters, details, keyboard dismissal and focus restoration.
  const desktopContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "no-preference" });
  // Freeze desktop QA at an instant when the visible western hemisphere is genuinely night-side.
  await desktopContext.addInitScript(() => {
    const NativeDate = Date;
    const fixedNow = new NativeDate("2026-12-08T03:00:00Z").valueOf();
    class FixedDate extends NativeDate {
      constructor(...args) { if (args.length === 0) super(fixedNow); else super(...args); }
      static now() { return fixedNow; }
    }
    window.Date = FixedDate;
  });
  await installEventFixtures(desktopContext);
  const desktop = await desktopContext.newPage();
  await desktop.goto(baseURL, { waitUntil: "domcontentloaded" });
  await desktop.locator(".event-row").first().waitFor();
  // Let the first solar phase settle before measuring the final palette contrast.
  await desktop.waitForTimeout(5000);
  const themeDebug = await desktop.locator(".app-shell").evaluate((node) => {
    const card = node.querySelector(".insight-live-card");
    const description = card?.querySelector(".insight-card-description");
    const shellStyle = getComputedStyle(node);
    return {
      mode: node.getAttribute("data-time-mode"),
      surfaceToken: shellStyle.getPropertyValue("--surface").trim(),
      mutedToken: shellStyle.getPropertyValue("--muted").trim(),
      cardBackground: card ? getComputedStyle(card).backgroundColor : null,
      cardTransitionProperty: card ? getComputedStyle(card).transitionProperty : null,
      cardTransitionDuration: card ? getComputedStyle(card).transitionDuration : null,
      descriptionColor: description ? getComputedStyle(description).color : null,
    };
  });
  console.log("solar theme debug", JSON.stringify(themeDebug));
  await noHorizontalOverflow(desktop, "desktop default");
  assert.equal(await desktop.locator(".feed-panel[data-feed-mode='demo'] .event-ticker:visible").count(), 0,
    "demo cards must not display placeholder event descriptions");
  assert.equal(await desktop.locator(".stage-heading, .globe-footer, .globe-instruction").count(), 0,
    "removed explanatory overlays must stay absent");
  await audit(desktop, "desktop default");
  await desktop.screenshot({ path: "artifacts/desktop-default.png", fullPage: true });
  assert.equal(await desktop.locator(".atmosphere-layer").first().evaluate((node) => getComputedStyle(node).transitionDuration), "3.2s",
    "atmosphere opacity must crossfade on the same solar clock");
  const shellPalette = await desktop.locator(".app-shell").evaluate((node) => ({
    properties: getComputedStyle(node).transitionProperty.split(",").map((value) => value.trim()),
    durations: getComputedStyle(node).transitionDuration.split(",").map((value) => value.trim()),
    token: getComputedStyle(node).getPropertyValue("--solar-transition").trim(),
  }));
  assert.equal(shellPalette.token, "3.2s", "the shell solar token must retain its 3.2-second coordinated timing");
  assert.ok(["--surface", "--surface-strong", "--ink", "--muted", "--line", "--line-strong", "--glass-highlight", "--globe-land", "--globe-panel-surface", "--event-card", "--event-card-hover"].every((name) => shellPalette.properties.includes(name)),
    `all major UI and globe colours must interpolate at the token source: ${JSON.stringify(shellPalette)}`);
  for (const selector of [".app-shell .event-row", ".app-shell .insight-live-card"]) {
    const properties = await desktop.locator(selector).first().evaluate((node) => getComputedStyle(node).transitionProperty.split(",").map((value) => value.trim()));
    assert.ok(!properties.includes("color") && !properties.includes("background") && !properties.includes("background-color") && !properties.includes("border-color"),
      `${selector} must consume the shared palette tokens without a second, lagging colour transition: ${properties.join(", ")}`);
  }
  const landTransitions = await desktop.locator(".globe-land-face").evaluate((node) => getComputedStyle(node).transitionProperty.split(",").map((value) => value.trim()));
  const oceanTransitions = await desktop.locator(".globe-ocean").evaluate((node) => getComputedStyle(node).transitionProperty.split(",").map((value) => value.trim()));
  assert.ok(!landTransitions.includes("fill") && !landTransitions.includes("stroke"),
    "globe land fill/stroke must follow the shared colour tokens without a second fade");
  assert.ok(!oceanTransitions.includes("background") && !oceanTransitions.includes("background-color") && !oceanTransitions.includes("border-color"),
    "globe ocean colour must follow the shared token without a second fade");
  // Sample the actual Key and Filter surfaces during the 3.2s solar transition.
  await desktop.locator(".app-shell").evaluate((node) => node.setAttribute("data-time-mode", "day"));
  await desktop.waitForTimeout(3_400);
  const dayControls = await desktop.evaluate(() => {
    const key = document.querySelector(".key-control"), filter = document.querySelector(".filter-toggle");
    return { key: getComputedStyle(key).backgroundColor, filter: getComputedStyle(filter).backgroundColor };
  });
  await desktop.locator(".app-shell").evaluate((node) => node.setAttribute("data-time-mode", "night"));
  await desktop.waitForTimeout(1_500);
  const midControls = await desktop.evaluate(() => {
    const key = document.querySelector(".key-control"), filter = document.querySelector(".filter-toggle");
    return { key: getComputedStyle(key).backgroundColor, filter: getComputedStyle(filter).backgroundColor };
  });
  await desktop.waitForTimeout(1_900);
  const nightControls = await desktop.evaluate(() => {
    const key = document.querySelector(".key-control"), filter = document.querySelector(".filter-toggle");
    return { key: getComputedStyle(key).backgroundColor, filter: getComputedStyle(filter).backgroundColor };
  });
  assert.notEqual(dayControls.key, midControls.key, "Key fill must interpolate during day-to-night, not snap at phase change");
  assert.notEqual(midControls.key, nightControls.key, "Key fill must continue interpolating through the end of day-to-night");
  assert.notEqual(dayControls.filter, midControls.filter, "Filter fill must interpolate during day-to-night, not snap at phase change");
  assert.notEqual(midControls.filter, nightControls.filter, "Filter fill must continue interpolating through the end of day-to-night");
  assert.equal(midControls.key, midControls.filter, "Key and Filter must remain in sync throughout the transition");
  await assertNoIdleEmerald(desktop, "desktop resting state");
  assert.equal(await desktop.locator(".brand-home-eye").evaluate((node) => getComputedStyle(node).animationDuration), "60s",
    "the eye mark must hold and alternate on a 60-second cycle");
  assert.equal(await desktop.locator(".brand-home-wordmark").evaluate((node) => getComputedStyle(node).animationDuration), "60s",
    "the wordmark must share the eye's 60-second alternating cycle");
  assert.equal(await desktop.locator(".brand-home").evaluate((node) => getComputedStyle(node).width), "162px",
    "the animated brand must preserve the original 162px lockup footprint");
  assert.equal(await desktop.locator(".brand-home-eye").evaluate((node) => getComputedStyle(node).width), "28px",
    "the eye mark must preserve its original size");
  assert.equal(await desktop.locator(".brand-home-wordmark").evaluate((node) => getComputedStyle(node).width), "116px",
    "the wordmark must preserve its original size");
  await captureVisualVariants(desktop, "desktop-visual");
  await captureResponseVariants(desktop, "desktop");
  for (const [width, height] of [[1024, 768], [1280, 800], [1366, 768], [1440, 900], [1920, 1080]]) {
    await desktop.setViewportSize({ width, height });
    await noHorizontalOverflow(desktop, `desktop ${width}x${height}`);
  }
  await desktop.setViewportSize({ width: 1440, height: 900 });

  // Observatory tiles must be populated only by the verified 24-hour intelligence API.
  const insightCards = desktop.locator(".insight-live-card");
  assert.equal(await insightCards.count(), 4, "the four source-grounded intelligence widgets should render");
  assert.equal(await desktop.locator(".observatory").getByText(/illustrative|sample data|not live intelligence/i).count(), 0,
    "the Observatory must not display illustrative-data disclaimers or sample metrics");
  assert.equal(await desktop.locator(".insight-sample-note").count(), 0,
    "the obsolete illustrative sample note must be removed");
  assert.equal(await desktop.locator('[aria-label="Youngest money-maker"]').getByText("Not yet verified").count(), 1,
    "the age metric must remain explicitly unavailable until sourced age claims exist");
  assert.equal(await desktop.locator(".insight-card button").count(), 0,
    "metric cards remain informational; source links are direct attribution, not modal actions");
  assert.equal(await desktop.getByRole("dialog", { name: "Most active event category" }).count(), 0,
    "the Observatory must not open an obsolete sample-data dialog");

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
  await installEventFixtures(mobileContext);
  const mobile = await mobileContext.newPage();
  await mobile.goto(baseURL, { waitUntil: "domcontentloaded" });
  await mobile.locator(".event-row").first().waitFor({ state: "attached" });
  await mobile.waitForTimeout(5000);
  const globeViewport = mobile.locator(".globe-panel");
  const supportingScroll = mobile.locator(".supporting-scroll");
  const globeViewportBox = await globeViewport.boundingBox();
  const supportingScrollBox = await supportingScroll.boundingBox();
  assert.ok(globeViewportBox && supportingScrollBox &&
    supportingScrollBox.y >= globeViewportBox.y + globeViewportBox.height - 1,
    "mobile supporting content must occupy a separate row below the globe");
  const mobileScrollMetrics = await mobile.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: window.innerHeight,
    bodyOverflowY: getComputedStyle(document.body).overflowY,
  }));
  assert.ok(mobileScrollMetrics.documentWidth <= mobileScrollMetrics.viewportWidth + 1,
    "mobile page must not overflow horizontally");
  assert.ok(mobileScrollMetrics.documentHeight > mobileScrollMetrics.viewportHeight,
    "mobile supporting content must remain reachable through natural page scrolling");
  assert.notEqual(mobileScrollMetrics.bodyOverflowY, "hidden",
    "mobile document scrolling must remain available");
  await mobile.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await mobile.waitForTimeout(100);
  const reachedPageEnd = await mobile.evaluate(() =>
    window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2);
  assert.equal(reachedPageEnd, true, "mobile page must scroll naturally through its supporting content");
  await mobile.evaluate(() => window.scrollTo(0, 0));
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
  const mobileInsightCards = mobile.locator(".insight-live-card");
  assert.equal(await mobileInsightCards.count(), 4, "the four source-grounded Observatory widgets should render on mobile");
  await mobile.locator(".observatory").scrollIntoViewIfNeeded();
  await mobile.screenshot({ path: "artifacts/mobile-observatory-grid.png", fullPage: false });
  assert.equal(await mobile.locator(".insight-sample-note").count(), 0,
    "mobile Observatory must not show the illustrative sample note");
  assert.equal(await mobile.getByRole("dialog", { name: "Most active event category" }).count(), 0,
    "mobile Observatory cards must remain informational, not open sample-data dialogs");
  await noHorizontalOverflow(mobile, "mobile Observatory grid");
  await audit(mobile, "mobile Observatory grid");

  // Selecting a visible inline feed item opens the compact detail sheet over the globe.
  const mobileEvent = mobile.locator(".event-row:visible").first();
  await mobileEvent.click();
  const detailDialog = mobile.locator(".detail-panel[role='dialog'][aria-modal='true']");
  await detailDialog.waitFor();
  const originalMode = await mobile.locator(".app-shell").getAttribute("data-time-mode") ?? "day";
  await mobile.addStyleTag({ content: `
    .app-shell { transition:none !important; }
    .app-shell .atmosphere-layer,.app-shell[data-time-mode] .brand-home-wordmark { transition:none !important; }
  ` });
  for (const phase of ["dawn", "day", "dusk", "night"]) {
    await mobile.evaluate((mode) => {
      const shell = document.querySelector(".app-shell");
      shell?.setAttribute("data-time-mode", mode);
      shell?.setAttribute("data-theme", mode === "night" ? "dark" : "light");
    }, phase);
    const detailPalette = await detailDialog.evaluate((node) => {
      const shell = document.querySelector(".app-shell");
      const button = node.querySelector("button");
      const probe = document.createElement("span");
      probe.style.cssText = "position:absolute;visibility:hidden;background-color:var(--surface);color:var(--ink);border:1px solid var(--line-strong);";
      const strongSurfaceProbe = document.createElement("span");
      strongSurfaceProbe.style.cssText = "position:absolute;visibility:hidden;background-color:var(--surface-strong);";
      shell.append(probe, strongSurfaceProbe);
      const probeStyle = getComputedStyle(probe);
      const strongSurface = getComputedStyle(strongSurfaceProbe).backgroundColor;
      const result = {
        background: getComputedStyle(node).backgroundColor,
        ink: getComputedStyle(node).color,
        border: getComputedStyle(node).borderTopColor,
        surface: probeStyle.backgroundColor,
        inkToken: probeStyle.color,
        line: probeStyle.borderTopColor,
        buttonBackground: button ? getComputedStyle(button).backgroundColor : null,
        buttonBackdropFilter: button ? getComputedStyle(button).backdropFilter : null,
        buttonBorder: button ? getComputedStyle(button).borderTopColor : null,
        buttonSurface: strongSurface,
      };
      probe.remove();
      strongSurfaceProbe.remove();
      return result;
    });
    assert.equal(detailPalette.background, detailPalette.buttonSurface, `${phase} detail window must use the opaque interpolated solar surface`);
    assert.equal(await detailDialog.evaluate((node) => getComputedStyle(node).backdropFilter), "none", `${phase} detail window must not leave a square backdrop-filter artifact at its rounded corners`);
    assert.equal(detailPalette.ink, detailPalette.inkToken, `${phase} detail text must use the shared solar ink`);
    assert.equal(detailPalette.border, detailPalette.line, `${phase} detail border must use the shared solar line token`);
    // The close control is a translucent glass button, not an opaque surface token.
    // Assert its optical treatment directly; the former token-equality assertion
    // incorrectly rejected the intentional rgba(255,255,255,.38) glass material.
    assert.match(detailPalette.buttonBackground ?? "", /^rgba\(/, `${phase} detail controls must retain a translucent glass fill`);
    assert.ok(Number(detailPalette.buttonBackground.match(/,\s*([0-9.]+)\)$/)?.[1]) >= 0.25,
      `${phase} detail controls must retain enough glass tint for legibility`);
    assert.match(detailPalette.buttonBackdropFilter ?? "", /blur\(/, `${phase} detail controls must retain backdrop refraction`);
    assert.equal(detailPalette.buttonBorder, detailPalette.line, `${phase} detail controls must use the shared solar border token`);
  }
  await mobile.evaluate((mode) => {
    const shell = document.querySelector(".app-shell");
    shell?.setAttribute("data-time-mode", mode);
    shell?.setAttribute("data-theme", mode === "night" ? "dark" : "light");
  }, originalMode);
  const detailBox = await detailDialog.boundingBox();
  const mobileViewport = mobile.viewportSize();
  assert.ok(detailBox && mobileViewport && detailBox.y >= 12 && detailBox.y + detailBox.height <= mobileViewport.height - 12,
    `mobile event detail must remain fully inside the viewport: ${JSON.stringify({ detailBox, mobileViewport })}`);
  const quickLookLink = detailDialog.getByRole("link", { name: /Open full event record/ });
  assert.equal(await quickLookLink.isVisible(), true, "mobile quick-look must show an action to open the full event record");
  assert.equal(await quickLookLink.getAttribute("href"), "/events/demo-001", "the action must target the selected event id");
  const feedSurface = await mobile.locator(".feed-panel").evaluate((node) => ({
    backdrop: getComputedStyle(node).backdropFilter,
    overflow: getComputedStyle(node).overflow,
    clipPath: getComputedStyle(node).clipPath,
  }));
  assert.equal(feedSurface.backdrop, "none", "mobile Activity surface must not create a square backdrop-filter bleed at its rounded corners");
  assert.equal(feedSurface.overflow, "hidden", "mobile Activity surface must clip its children to the rounded silhouette");
  assert.match(feedSurface.clipPath, /round/, "mobile Activity surface must clip to its rounded corners");
  assert.equal(await mobile.locator(".main-stage").getAttribute("inert") !== null, true,
    "the background stage must be inert while the detail sheet is open");
  assert.equal(await mobile.locator("#event-detail-title").evaluate((node) => document.activeElement === node), true,
    "opening mobile details should focus the event heading");
  await noHorizontalOverflow(mobile, "mobile detail sheet");
  assert.equal(await detailDialog.evaluate((node) => getComputedStyle(node).overflowX), "hidden", "event detail must never scroll horizontally");
  assert.equal(await detailDialog.evaluate((node) => getComputedStyle(node).clipPath.includes("round")), true, "event detail must clip its glass capture to rounded corners");
  assert.equal(await detailDialog.locator(".detail-content").evaluate((node) => getComputedStyle(node).overflowY), "auto", "event detail content must scroll vertically inside the fixed window");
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
  await quickLookLink.click();
  await mobile.waitForURL("**/events/demo-001");
  assert.equal(await mobile.locator("#event-detail-title").innerText(), "Series B funding round announced", "full event page must resolve the selected record");
  assert.equal(await mobile.getByText("Illustrative fixture only. Not live deal data or investment advice.").count(), 1, "fixture record must remain explicitly labelled as illustrative");
  assert.equal(await mobile.getByRole("link", { name: "Back to globe" }).count(), 1, "full event page must provide navigation back to the globe");
  await mobile.getByRole("link", { name: "Back to globe" }).click();
  await mobile.waitForURL(`${baseURL}/`);
  await mobile.locator(".event-row").first().waitFor();
  await mobile.locator(".event-row").first().click();
  await mobile.locator(".detail-panel[role='dialog']").waitFor();
  await mobile.keyboard.press("Escape");
  assert.equal(await mobile.locator(".event-row").first().evaluate((node) => document.activeElement === node), true,
    "closing mobile details should restore focus to the selected inline feed row");

  // Developer animation lab: both buttons must drive the same event row and globe marker paths.
  const labContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const lab = await labContext.newPage();
  await lab.goto(`${baseURL}/dev/animations`, { waitUntil: "domcontentloaded" });
  await lab.getByRole("button", { name: "Simulate blue event" }).click();
  await lab.locator(".event-row.is-new:not(.is-emerald)").first().waitFor();
  await lab.locator(".map-marker.marker-arrival-blue").first().waitFor({ state: "attached" });
  const blueSweep = await lab.locator(".event-row.is-new:not(.is-emerald)").first().evaluate((node) => getComputedStyle(node, "::after").animationName);
  assert.equal(blueSweep, "event-blue-arrival", "standard events must receive only the blue-white sweep");
  await lab.getByRole("button", { name: "Simulate green event" }).click();
  await lab.locator(".event-row.is-emerald.is-new").first().waitFor();
  await lab.locator(".map-marker.marker-arrival-green").first().waitFor({ state: "attached" });
  const greenRow = lab.locator(".event-row.is-emerald.is-new").first();
  const greenSweeps = await greenRow.evaluate((node) => ({ green: getComputedStyle(node, "::before").animationName, blue: getComputedStyle(node, "::after").animationName }));
  assert.equal(greenSweeps.green, "event-green-arrival", "priority events must receive the green sweep");
  assert.equal(greenSweeps.blue, "none", "priority events must not receive a blue sweep");
  await audit(lab, "developer event animation lab");
  await lab.screenshot({ path: "artifacts/desktop-event-animation-lab.png", fullPage: false });
  await labContext.close();

  // Reduced-motion preference keeps the interface usable while suppressing one-shot arrival travel.
  const reducedContext = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  await installEventFixtures(reducedContext);
  const reduced = await reducedContext.newPage();
  await reduced.goto(baseURL, { waitUntil: "domcontentloaded" });
  await reduced.locator(".event-row").first().waitFor();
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
