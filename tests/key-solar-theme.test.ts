import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");
const marker = "/* Key glass solar crossfade regression fix — 2026-12-09.";
const fix = css.slice(css.lastIndexOf(marker));
const declarations = fix.slice(fix.indexOf("{"));

test("Key and Filter glass tint is driven by interpolated solar tokens, not Glisse phase outputs", () => {
  assert.ok(fix.length > 0, "the solar crossfade correction must remain present");
  assert.match(fix, /background-color:\s*color-mix\([^;]*var\(--surface-strong\)/s);
  assert.match(fix, /var\(--glass-highlight\)/);
  assert.match(fix, /var\(--surface\)/);
  assert.match(fix, /border:\s*1px solid color-mix\([^;]*var\(--line-strong\)/s);
  assert.match(fix, /color:\s*var\(--ink\)/);
  assert.doesNotMatch(declarations, /--lg-glass|--lg-rim/);
  assert.match(fix, /\.app-shell \.filter-toggle\.lg-button/);
});

test("generic night button styling must not hard-code Key or Filter backgrounds", () => {
  const genericDayRule = css.match(/\.app-shell button:not\(\.event-row\):not\(\.map-marker\):not\(\.pulse-column\):not\(\.key-control\):not\(\.filter-toggle\):not\(\.close-detail\) \{[^}]*\}/s);
  const genericNightRule = css.match(/\.app-shell\[data-time-mode="night"\] button:not\(\.event-row\):not\(\.map-marker\):not\(\.pulse-column\):not\(\.key-control\):not\(\.filter-toggle\):not\(\.close-detail\) \{[^}]*\}/s);
  assert.ok(genericDayRule, "generic glass treatment must exclude the solar controls");
  assert.ok(genericNightRule, "generic night tint must exclude the solar controls");
  assert.match(css, /@property --surface-strong \{ syntax: "<color>"/);
  assert.match(css, /--surface-strong var\(--solar-transition\)/);
});

test("Key and Filter ambient colour is not given a second independent transition", () => {
  assert.match(fix, /transition-property:\s*box-shadow, transform/);
  assert.doesNotMatch(fix, /transition-property:[^;]*(?:background|color|border)/);
});
