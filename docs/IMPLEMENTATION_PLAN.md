# Never Sleep — implementation roadmap

This is the execution contract for a sequence of separate Claude coding-agent sessions. Work phases strictly in order. Each phase should be small enough to complete and review in a free-tier session.

## How to use this plan

For each phase, start a fresh agent with:

Go into this public repository:
https://github.com/2f22vtd4kr-cloud/NeverSleep

Read AGENTS.md, README.md, docs/ARCHITECTURE.md, docs/DESIGN_DIRECTION.md, and docs/IMPLEMENTATION_PLAN.md. Inspect the current code and recent commits; the repository is the source of truth.

You are responsible ONLY for Phase N. First state the phase goal, prerequisites, files likely to change, and acceptance criteria. Then implement that phase without starting later phases.

Design is a hard requirement. The existing scaffold's visual styling is explicitly NOT approved and must not be copied or incrementally polished. Follow docs/DESIGN_DIRECTION.md. If available in your environment, use the unslop skill to audit and redesign the UI and UI UX Pro Max for design-system reasoning. Use the supplied design/component references selectively. Do not output a generic AI dashboard, neon-glow globe, gradient-heavy crypto UI, or card soup.

Keep the product coherent across separate Claude chats: preserve shared types, component boundaries, naming, routes, and documented decisions. After implementation, run checks, visually inspect desktop and mobile where possible, and update the phase handoff with exact files, decisions, test results, screenshots/observations, limitations, and the next phase's first action. Do not claim a check or visual review you did not actually perform.

The repository is the source of truth. A new agent must inspect actual code and git history rather than trusting a previous chat.

### Rules for every phase

- Do not skip prerequisites.
- Do not change shared contracts casually. If a contract must change, update the architecture document and all consumers in the same phase.
- Keep demo data clearly labelled until real ingestion is implemented and tested.
- Keep each PR/commit focused on one phase.
- Every phase ends with tests/checks and a handoff note.
- Every UI phase must follow `docs/DESIGN_DIRECTION.md` and include visual validation, not just a successful build.
- If a phase changes layout or interaction, preserve a concise before/after screenshot or a precise visual review note in its handoff when the environment allows.
- If a phase is too large in practice, split it into numbered subphases before implementation; do not leave half-integrated code.

## Phase 0 — Repository foundation (DONE in initial setup)

**Goal:** Establish a working, coherent app shell and durable project instructions.

Scope:
- Next.js App Router + TypeScript setup.
- Minimal interface shell with a geographic activity surface, compact event feed, filters, and on-demand event details.
- Shared demo event contract.
- Root documentation and agent continuity rules.

Acceptance:
- `npm install` succeeds.
- `npm run typecheck`, `npm run lint`, and `npm run build` pass.
- Demo data is explicitly labelled and not represented as live intelligence.

Handoff:
- Status: scaffold committed by project owner/assistant; run checks in Phase 1 to verify in the local environment.
- Known limitation: the globe is a lightweight stylized SVG prototype, not a true 3D globe; metrics and events are illustrative fixtures.

## Phase 1 — Frontend baseline and visual reset

**Goal:** Verify the scaffold, then replace its unapproved generic dashboard styling with a deliberate, minimal Never Sleep interface before feature work begins.

Scope:
- Install dependencies and run baseline checks; record existing failures before fixing them.
- Audit the current UI using the process in `docs/DESIGN_DIRECTION.md`. Explicitly identify generic AI-dashboard patterns and remove them rather than polishing them.
- Use UI UX Pro Max to reason about a coherent design system if available. Use the unslop skill if available for its audit-and-pass workflow. If neither is installed, follow the design brief manually; do not spend the phase installing large toolchains.
- Establish design tokens for surfaces, typography, spacing, borders, data colors, focus states, and motion.
- Redesign desktop and mobile information hierarchy around the globe as the central functional data surface, a compact live feed, and on-demand detail panels.
- Use collapsible/drawer/popover patterns for secondary controls and deep information. Keep the default canvas calm and legible.
- Keep demo fixtures clearly marked. Do not invent live-looking metrics or fake agent status.
- Fix TypeScript, ESLint, Next.js, responsiveness, console, and hydration issues.
- Add/update visual regression or interaction checks where practical.

Do not:
- Add backend services, AI providers, or live feeds.
- Add 3D globe infrastructure yet; that belongs to Phase 4.
- Preserve the existing scaffold's visual styling merely for continuity. The design direction is intentionally being reset.
- Install every library in the reference list. Add only dependencies justified by an implemented interaction or component.

Acceptance:
- Dev server starts and production build succeeds.
- Lint and typecheck pass.
- Desktop and mobile layouts have no horizontal overflow.
- The result follows `docs/DESIGN_DIRECTION.md` and avoids the explicitly banned visual patterns.
- Main view is minimal by default; deeper information is discoverable through purposeful controls.
- All visible controls work; no fake live state or decorative-only charts.
- Demo labels remain visible.
- Visual review is documented with viewport sizes and screenshots or precise observations.

Handoff:
- Status: complete — implementation and acceptance checks verified in the Phase 2 session; the PR deploy preview reported ready.
- Replaced the original dark neon dashboard with a light paper interface: compact activity feed, geographic globe surface, and event details opened only after selection.
- Globe markers are projected from fixture latitude/longitude; drag rotation, west/east controls, reset, and marker selection are implemented. Coarse hand-drawn land outlines are placeholders for Phase 4.
- Search and event-category filters update both the feed and globe. Filter options are disclosed from a compact control. Event details include expandable evidence/source, capital path, and analysis sections. Desktop uses a side panel; mobile uses a bottom sheet and a separate feed drawer.
- Removed invented KPIs, growth percentages, ticker, simulated system status, glow, gradients, orbit rings, and nonfunctional controls. Demo fixtures are labelled; no live sources or realtime state are implied.
- Files changed: `app/page.tsx`, `app/globals.css`, `app/layout.tsx`, `README.md`.
- Initial verification was pending when Phase 1 was first merged. It was completed in the Phase 2 session below; no lockfile was generated.

Phase 1 verification (performed at the start of the Phase 2 session, 2026-12-02):
- Status: verified; the PR deploy preview subsequently reported ready. A local production build was not run.
- Environment: Node 22.23, existing `node_modules`; no lockfile in the repository (none generated in this session either).
- `npm run typecheck`: passed with no errors before any change.
- `npm run lint`: initially failed with 1 error (`@next/next/no-html-link-for-pages` — the wordmark used `<a href="/">`) and 1 warning (`import/no-anonymous-default-export` in `eslint.config.mjs`). Fixed: the wordmark now uses `next/link` (renders the same `<a>`), and the config array is assigned before export. Lint now passes with no errors or warnings.
- Dev server: started via `netlify dev` (Next.js dev underneath); `/` returned 200.
- `npm run build`: not run locally because the hosting environment prohibits local build commands. The PR's Netlify deploy-preview status reported **ready**, providing deployment-side build verification.
- Browser review: headless Chromium (Playwright, installed outside the repository; not a project dependency) at 1440×900 and 390×844. Exercised: default view; filter disclosure; Funding filter; search "london" + clear; feed row selection; capital-path disclosure; east rotation ×2; map key; detail close; rotation reset; marker selection by keyboard (focus + Enter); mobile feed drawer open, row selection (drawer closes, bottom sheet opens), sheet close. All behaved as described in the Phase 1 handoff. Horizontal overflow was 0px in every state. No hydration errors or React warnings in the browser console.
- Minor observations, not fixed (CSS untouched in Phase 2): the dev build logs two autoprefixer warnings ("end value has mixed support, consider using flex-end") from `align-items:end` in `app/globals.css`; behavior is correct in Chromium. The Next.js dev-mode indicator overlaps the feed footer at bottom-left in dev only.
## Phase 2 — Extract reusable UI components

**Goal:** Reduce the page into predictable components without changing the experience.

Scope:
- Extract top bar, activity feed, filter controls, event row, globe panel, metrics, details panel, and footer into `components/`.
- Keep shared event types in `lib/`.
- Keep state ownership clear; use props and callbacks.
- Preserve visual output and responsive behavior.

Acceptance:
- No material visual regression.
- Components have typed props.
- No duplicated category mapping or event formatting logic.

Handoff:
- Status: complete (acceptance criteria met and verified in a browser); local `npm run build` not run, but the PR's Netlify deploy preview reported ready.
- What changed:
  - `app/page.tsx` is now only the state owner and composer. It owns the search query, category filter, selected event, and mobile feed-drawer state, derives the filtered event set once, and passes it to both the feed and globe through props/callbacks.
  - New components in `components/` (named exports, typed props): `TopBar`, `ActivityFeed`, `FilterControls`, `EventRow`, `FeedMetrics` (`FeedCount`, `FeedSummary`), `GlobePanel`, `GlobeMarker`, `MapKey`, `EventDetails` (with a private `DetailDisclosure`), `StageHeading`, `StageFooter`.
  - New `lib/event-format.ts`: `EVENT_CATEGORIES`, `CATEGORY_META` (singular/plural labels), `CATEGORY_FILTER_OPTIONS`, `CategoryFilter`, `formatCategory`, `filterEvents`, `formatEventCount`, `entityMonogram`. The map key now derives its labels from `CATEGORY_META` instead of hard-coding them, so category labels exist in exactly one place.
  - New `lib/globe-geometry.ts`: React-free projection (`project`, `polygonPath`, `latitudeEllipseRadius`), globe constants (centre, radius, default rotation, rotation step, drag sensitivity), graticule offsets, and the placeholder land outlines.
  - `lib/demo-data.ts` (the `ActivityEvent` contract) is unchanged.
  - Tooling: `npm test` script using Node's built-in test runner on `tests/**/*.test.ts` (no new dependency; needs Node ≥ 22.18 for native TypeScript type stripping). `tsconfig.json` gained `allowImportingTsExtensions` so tests can import `../lib/*.ts`. `eslint.config.mjs` lint warning fixed. `.gitignore` now ignores `.netlify`, `next-env.d.ts`, and `*.tsbuildinfo` (generated files).
  - Tests: `tests/event-format.test.ts` (category metadata/filter options, labels, search + category filtering, count formatting, monogram) and `tests/globe-geometry.test.ts` (projection orientation, far-hemisphere culling, polygon path, graticule radius).
- Commands run and results:
  - `npm run lint`: pass (0 errors, 0 warnings).
  - `npm run typecheck`: pass.
  - `npm test`: 13 tests, 13 pass, 0 fail.
  - `npm run build`: not run locally (the hosting environment prohibits local build commands); the PR's Netlify deploy-preview status reported ready.
  - Visual regression: the same headless-Chromium script captured 13 states (9 desktop at 1440×900, 4 mobile at 390×844 — listed in the Phase 1 verification note) before and after the refactor. The serialized `<main>` DOM was identical in all 13 states apart from attribute order on the wordmark link (`next/link` emits `href` after `aria-label`), and full-page screenshots were pixel-identical (0 differing pixels) in all 13. Overflow 0px everywhere; no console errors. Screenshots are not committed (local scratch only).
- Decisions/contracts introduced:
  - Category presentation and feed filtering live only in `lib/event-format.ts`; components must not redefine labels, filter options, or search fields.
  - Globe projection maths and placeholder geography live in `lib/globe-geometry.ts`; `GlobePanel` owns only view state (rotation, key disclosure). Phase 4 should replace the renderer behind `GlobePanel`'s props (`events`, `selectedId`, `onSelect`).
  - Shared view state stays in `app/page.tsx`; components receive state via props. `FilterControls` locally owns only its disclosure open state.
  - "Metrics" means the real count readouts of the displayed fixture set (`FeedCount`, `FeedSummary`, visible-marker count in `GlobePanel`); no KPIs were added.
  - No new runtime or dev dependencies.
- Known limitations:
  - Production build not confirmed locally (see above).
  - Marker fill colours remain inline hex values in `GlobeMarker` (unchanged from Phase 1); moving them to CSS tokens belongs in a visual pass, not this no-change refactor.
  - All components are client components because the page is a client component; the static ones (`StageHeading`, `StageFooter`, `TopBar`) could become server components if the page is split later.
- Next step for Phase 3: read `lib/demo-data.ts` and `lib/event-format.ts`, then add the versioned canonical schema in `lib/` (e.g. `lib/event-schema.ts`) with parsing/validation tests under `tests/`, plus an adapter that maps it to `ActivityEvent` so existing components keep working unchanged.

## Phase 3 — Define and validate the production event schema

**Goal:** Introduce a versioned canonical event contract alongside the prototype fixture type.

Scope:
- Add a schema library only if justified (Zod recommended).
- Define entity roles, amount/currency semantics, timestamps, geography, evidence status, confidence, source references, claims, expiry, and dedupe key.
- Add parsing/validation and unit tests.
- Add an adapter from the current demo fixtures to the new UI contract.

Acceptance:
- Valid fixtures parse.
- Invalid/malformed model output is rejected with useful errors.
- Unknown amount and location values remain nullable, not invented.
- No existing UI breakage.

Handoff:
- Status: implementation complete in PR #3; canonical schema version 1 is defined in `lib/event-schema.ts` with Zod 4, and `lib/event-adapter.ts` maps validated records to the unchanged `ActivityEvent` UI contract.
- Schema decisions: strict objects; explicit nulls for unknowns; semantic entity roles and primary-role mapping; typed disclosed/estimated/undisclosed amounts; runtime ICU currency-code validation; nullable geography and coordinate provenance; distinct occurrence/publication/detection timestamps; a maximum 60-second live window; structural evidence-status minimums; confidence rationale; source/claim references; fixture/pipeline separation.
- Deduplication: `deriveDedupeKey` uses event type, normalized sorted role/name pairs, and UTC occurrence date (or `undated`). Validation checks exact equality with the derived key. This is not fuzzy entity resolution; alias resolution and fuzzy matching remain Phases 8 and 14.
- Adapter behavior: supported event types map to current UI categories; missing coordinates and unsupported UI event types are skipped and reported; unknown values are explicit; corroborated is displayed no stronger than reported. The page still renders original demo data; the adapter is not wired into the UI in this phase.
- Evidence limitation: schema v1 checks only structural source requirements. It does not prove independence, validate claims against source content, or establish truth. Phase 12 owns substantive corroboration/evidence evaluation.
- Tests added: schema and adapter suites plus canonical demo fixtures. The agent reported 46/46 tests, lint, and typecheck passing before the review follow-up. Review follow-up added regression tests for mismatched dedupe keys and invalid currency codes. Those follow-up checks were not rerun in the merge environment: outbound GitHub access from the local shell was unavailable and no GitHub Actions/status checks were reported for the updated head. No local production build was run.
- Scope boundary: no ingestion, backend, live API, or UI integration is included. Before beginning Phase 4, run `npm test`, `npm run lint`, `npm run typecheck`, and the production build in a connected development/deployment environment; resolve any failures first.
- Next action: Phase 4 replaces the coarse SVG geography with a dedicated, lightweight globe renderer while preserving the existing `GlobePanel` interaction boundary and restrained design direction.

## Phase 4 — Globe renderer v1

**Goal:** Replace the illustrative SVG with an interactive, lightweight globe component.

Scope:
- Evaluate a small set of globe approaches (for example, Three.js globe with React Three Fiber vs. a lean WebGL/canvas implementation).
- Choose based on bundle size, mobile performance, marker volume, accessibility fallback, and developer complexity.
- Implement rotation, zoom, event markers, selected marker state, and basic geographic placement.
- Add marker clustering/aggregation at low zoom if needed.
- Lazy-load the renderer and retain a useful fallback.

Acceptance:
- Globe remains responsive on a mid-range mobile device.
- Markers map to event coordinates.
- Selecting a marker selects the same event in the feed and detail panel.
- Reduced-motion and renderer-failure fallbacks work.

Handoff:
- Status: merged (PR #4; merge commit `9523c8c757ef3a9c4108bbef040ed9004e8bf162`), with final verification still partial — implementation and the previously reported browser interaction checks are complete; a production build and fresh post-sizing desktop/mobile screenshots remain unverified in this session.
- Approach: evaluated Three.js/React Three Fiber against a d3-geo orthographic SVG renderer. Chose d3-geo + topojson-client + world-atlas (Natural Earth 1:110m, public-domain source data) for a smaller, crisp vector renderer with accessible SVG/DOM markers and no WebGL requirement.
- Files: `lib/globe-geometry.ts` (view/frame types, projection, rotate/zoom/normalize, viewport checks, screen-space clustering, view interpolation); `components/GlobeRenderer.tsx` (lazy-loaded SVG land, borders, graticule, markers, clusters, drag, pinch, wheel, keyboard); `components/GlobePanel.tsx` (stable `events`/`selectedId`/`onSelect` props, view ownership, selection centring, reduced-motion handling, error-boundary fallback); `GlobeMarker`, `MapKey`, `app/globals.css`, and `tests/globe-geometry.test.ts`.
- Also fixed the stale Phase 3 adapter-test dedupe key, updated the README and architecture guide to describe the real geographic renderer, and added `.github/workflows/ci.yml` for tests, lint, typecheck, and production build on PRs and pushes to main (Node 22.18).
- Checks reported by the implementing agent: `npm test` 50/50, `npm run lint`, `npm run typecheck`; Playwright interaction checks at 1440×900 and 390×844 reportedly covered selection sync, keyboard selection, drag, zoom, reduced motion, and renderer fallback. These are agent-reported, not independently rerun in this session.
- Remaining verification: no GitHub Actions run or status check was exposed for the branch commits; this session cannot execute the repository's local build/browser or inspect fresh screenshots. Do not describe the production build or final screenshot review as passed.
- Merge: PR #4 was squash-merged into `main` as `9523c8c757ef3a9c4108bbef040ed9004e8bf162` on 2026-12-02. The GitHub connector reports the PR closed/merged; no workflow run or commit status is exposed for the merge commit in this session.
- Next step: verify the production build through the new CI workflow (or a Netlify build), and capture/inspect final desktop and mobile screenshots after the measured-frame sizing change. Resolve any failure before declaring Phase 4 fully verified. Phase 5 may be planned, but should not absorb or conceal these outstanding Phase 4 checks.


## Phase 5 — UX polish and accessibility

**Goal:** Make the dashboard production-quality without changing its core information hierarchy.

Scope:
- Keyboard navigation and focus management.
- Accessible labels, contrast, reduced-motion behavior, empty/loading/error/disconnected states.
- Mobile drawer behavior for feed and details.
- Search and filter interaction polish.
- Add Storybook only if component-state complexity justifies it.

Acceptance:
- Core journey works by keyboard.
- No critical axe accessibility violations.
- Mobile layouts remain usable.
- Reduced-motion preference is respected.

Handoff:
- Status: complete.
- PR: [#5 — Phase 5: accessibility and mobile UX polish](https://github.com/2f22vtd4kr-cloud/NeverSleep/pull/5).
- Contrast token updated to meet WCAG AA (4.6:1 minimum); smallest CSS text size is 10px; wordmark accessible name matches its visible text.
- Added compact-layout modal behaviour for the feed drawer and event-detail sheet: background regions become inert, focus moves into the active dialog, Tab/Shift+Tab wrap inside it, Escape/backdrop/close controls dismiss it, and focus is restored to the invoking control or safe fallback. Desktop details remain non-modal.
- Added semantic feed list and selected states, search landmark, persistent disclosure targets, live status announcements, category marker shapes, actionable empty states and 40px mobile globe toolbar targets.
- Added shared SSR-safe media-query hook in `lib/use-media-query.ts` for the 760px compact breakpoint and reduced-motion preference. Globe selection transitions are immediate when reduced motion is requested.
- **CI passed** on head `aafd2e0baeafb77f9ca1b28ecdd216f638c2b663`, run [#15](https://github.com/2f22vtd4kr-cloud/NeverSleep/actions/runs/47034250336): 52/52 unit tests, lint, typecheck, production build, browser interaction checks and screenshot upload.
- Playwright browser journey verified desktop event selection, Escape dismissal and focus restoration; filter disclosure target remains mounted and toggles correctly; mobile feed and detail dialogs receive focus, keep background inert, wrap Tab/Shift+Tab, dismiss with Escape and restore focus; no horizontal overflow at 390×844.
- axe WCAG 2.1 A/AA audit returned **zero violations** in desktop default, mobile default, mobile feed dialog and mobile detail dialog.
- Captured desktop 1440×900, mobile 390×844 default, and mobile detail-sheet screenshots in the [Phase 5 CI artifact](https://github.com/2f22vtd4kr-cloud/NeverSleep/actions/runs/47034250336). Screenshots were visually inspected: the restrained editorial hierarchy is intact, the globe remains the main canvas, and the mobile sheet is usable without horizontal overflow.
- Browser QA uses Playwright 1.55.0 and axe-core/playwright 4.10.2 installed only in CI; no production dependency was added.
- Known limitation: the screenshots were captured against the production build served by Next.js in CI; the Netlify-hosted preview was not separately inspected. No live source or realtime behavior is implied by these checks.

## Phase 6 — Source inventory and ingestion policy

**Goal:** Choose a small, high-quality, legally usable set of public sources.

Scope:
- Create a source registry contract and documentation.
- Start with official company/investor press releases, RSS feeds, regulatory/filing sources, and selected licensed/public news feeds.
- Document X account monitoring options, API permissions, quotas, and terms before implementing collection.
- Define per-source polling/webhook strategy, rate limits, attribution, and allowed retention.
- Do not scrape sources simply because they are publicly viewable.

Acceptance:
- Each source has an owner, access method, terms/policy notes, rate budget, and attribution format.
- Source adapters can be disabled independently.
- No unauthorized X scraping.

Handoff:
- Status: complete for inventory, policy and registry design; no collectors or source adapters are implemented, and every source remains disabled.
- Added `docs/SOURCE_INVENTORY.md` with primary-source research for SEC EDGAR and RSS, TED, Companies House, GLEIF, USAspending, GDELT, X, official company/investor newsrooms and licensed business-news feeds. The comparison records owner/coverage, access/authentication, freshness/rate limits, cost/licensing, attribution/retention, reliability limitations and selection decisions.
- Added `docs/INGESTION_POLICY.md` covering source approval, permitted access, budgets/backoff, attribution, copyright/retention, privacy, AI extraction/evidence separation, kill switches and an enablement checklist.
- Added `lib/source-registry.ts` and `lib/source-registry-data.ts`: strict version-1 Zod registry with unique stable IDs, explicit unknowns, disabled-by-default entries and enablement gates. Seed entries include SEC EDGAR, SEC RSS, TED, Companies House, GLEIF, USAspending, GDELT and X.
- Registry enablement requires reviewed terms, verified rate limits, an explicit cost/licensing assessment, and a concrete retention period. Manual-review-only sources cannot be automatically enabled.
- Corrected draft research: TED has a documented 700 HTTP requests/minute fair-usage limit and procurement notices may be reused unless otherwise noted; GDELT Event/GKG streams update every 15 minutes; the current official X pricing page is pay-per-use and does not support the previously stated generic 3-million-read monthly cap.
- Updated `docs/ARCHITECTURE.md` to distinguish source registry metadata from per-event evidence provenance. The canonical event schema remains unchanged.
- No source adapters, workers, queues, API routes, scheduled jobs, model extraction or live event publishing were added.
- CI passed on final Phase 6 PR head `3e6327adb7dc2a04f4c8b316b31d3f10e3dba444`, run [#19](https://github.com/2f22vtd4kr-cloud/NeverSleep/actions/runs/47035102046): unit tests, lint, typecheck, production build, browser interaction/axe checks and screenshot upload.
- Phase 5 merged in PR #5 at `0a5f69704632dbe499f442ad432abff5bc2853a5`.
- Phase 6 merged in PR #7 at `c570cae3fdf3682550c0636576b0820c5be24afb`.
- Next: Phase 7 — backend/event API. Keep sources disabled until their individual Phase 10 adapter approvals are complete.

## Phase 7 — Backend foundation and event API

**Goal:** Add a small server-side API boundary for event delivery.

Scope:
- Select hosting/runtime and storage based on actual deployment constraints.
- Add server-side configuration validation and `.env.example`.
- Implement read-only endpoint for active events using the canonical schema.
- Add health endpoint and structured logging.
- Keep ingestion endpoints private/internal.

Acceptance:
- API returns validated event records.
- Missing secrets fail safely.
- Health endpoint reports dependencies accurately.
- No secrets enter browser bundles.

Handoff:
- Status: complete and merged in PR #8 at `b7eadff7cb174b4cd5f7f44d68590169092ff70d`.
- Final CI passed on PR head `f93ee80c2adee4ade55a8ba2e424d545136d39dd`, run [#29](https://github.com/2f22vtd4kr-cloud/NeverSleep/actions/runs/47040911740): 82 tests, lint, typecheck, production build, browser interaction/axe checks and screenshot upload.
- Runtime: Next.js App Router route handlers on the Node.js runtime, deployed by Netlify as functions. No separate backend service or infrastructure added.
- `GET /api/events` returns an API v1 envelope containing canonical schema v1 events only. It is force-dynamic, `Cache-Control: no-store`, rejects demo fixtures, malformed records, duplicate IDs, future records and expired records. Without a store it returns an explicit empty `not_configured` response and never substitutes demo data.
- `GET /api/health` distinguishes process liveness from event-delivery readiness, reports configuration/store/source-collection status and never exposes credentials.
- Server configuration is Zod-validated per request. Credential-like `NEXT_PUBLIC_*` names are rejected; error responses expose only stable error codes and request IDs.
- Added bounded JSON structured logging with request IDs, severity, timestamps and redaction.
- Added an `ActiveEventRepository` abstraction; the unconfigured implementation is intentionally empty. Phase 8 can supply a TTL store without changing the route contract.
- Endpoint tests cover canonical response shape, empty/unconfigured store, valid records, invalid/fixture/duplicate/expired/future filtering, unavailable store, no-store headers, invalid config, health readiness and secret absence.
- Known boundary: no event store, source collector, or live event exists yet. The health endpoint correctly remains not-ready.
- Map correction: switched the globe's 110m topology to Visionscarto World Atlas (Natural Earth-derived, BSD-3-Clause), whose UN-style boundary representation includes Crimea within Ukraine; added a geometry regression test verifying [34°E, 45°N] is inside Ukraine and outside Russia. See `docs/ARCHITECTURE.md` for the explicit cartographic convention.
- Netlify deploy preview is available at https://deploy-preview-8--neversleep-42pu.netlify.app; inspect globe and both API endpoints after CI passes.
- Merge only after the full test, lint, typecheck, production build and browser QA workflow passes.

## Phase 8 — Ephemeral event store and deduplication

**Goal:** Implement the 60-second live window without creating duplicate alert loops.

Scope:
- Add TTL-backed active-event storage.
- Add a separate deduplication key store with configurable TTL materially longer than 60 seconds.
- Add expiry cleanup and atomic idempotent publishing.
- Preserve an opened detail view for the current session after the live marker expires, without presenting it as live.
- Document separate provenance/audit retention.

Acceptance:
- Active events disappear after 60 seconds.
- Duplicate source reports resolve to one event, including concurrent publication attempts.
- Rediscovery during dedupe TTL does not republish; rediscovery after the TTL can publish again.
- Expired records do not appear in active-event API responses, even if physical cleanup is delayed.

Handoff:
- Status: complete. PR #14 CI run [#51](https://github.com/2f22vtd4kr-cloud/NeverSleep/actions/runs/47056827530) passed: 91 tests (90 passed, 1 opt-in real-Postgres integration test skipped), lint, typecheck, production build, Playwright interactions, axe checks and screenshot upload. Netlify deploy preview [#14](https://deploy-preview-14--neversleep-h9lo.netlify.app) reached success. The preview's `/api/health` endpoint could not be independently opened with the available browser fetcher; the real-Postgres integration test was not run because the CI environment has no provisioned database credentials.
- Storage foundation PR [#9](https://github.com/2f22vtd4kr-cloud/NeverSleep/pull/9) was squash-merged as `c107960bf4d6991383f2e4eb7996af165965d782`.
- This follow-up adds `lib/server/netlify-event-store.ts` (branch-aware PostgreSQL repository), `lib/server/publisher.ts` (canonical validation and atomic reservation + payload transaction), and `lib/server/event-cleanup.ts` (bounded, idempotent cleanup).
- `createEventRepository` selects the Netlify Postgres implementation. The existing `GET /api/events` contract is unchanged and reads active rows from the database; each read enforces `first_seen_at <= now < expires_at`. Health checks perform a database reachability query and report the store unavailable on connection failure.
- Internal pipeline publishing is exposed only through `publishPipelineEvent`; no public ingestion endpoint was added. Invalid schema, fixture origin, future first-seen timestamps and already-expired events are rejected before a DB connection is opened.
- The reservation uses a unique dedupe key and a conditional `ON CONFLICT ... WHERE expires_at <= now` upsert in the same transaction as the active event insert. Concurrent duplicates cannot both publish. Transaction failure rolls back the reservation and event together.
- Default dedupe TTL is 86,400 seconds (24 hours), configurable from 300 seconds to 2,592,000 seconds through `DEDUPE_TTL_SECONDS`. Netlify deployments select the Netlify driver automatically; outside Netlify, set `EVENT_STORE_DRIVER=netlify` only when a Netlify database connection is available.
- `netlify/functions/cleanup-expired-events.mts` runs every minute and removes expired active rows and dedupe reservations in separate bounded batches. Every API read still enforces expiry independently of this job.
- Added unit tests for validation, pipeline-only publishing, future/expired rejection, transaction ordering, duplicate reservations, rollback, and bounded cleanup. Added opt-in real-Postgres concurrency/expiry integration coverage in `tests/netlify-db.integration.test.ts` (`RUN_NETLIFY_DB_INTEGRATION=1`).
- Updated `README.md`, `docs/ARCHITECTURE.md`, and `.env.example`. No collectors, source adapters, AI extraction, evidence evaluator, or SSE/client realtime integration were added; these remain later phases.
- The dashboard still uses clearly labelled demo fixtures until Phase 9 connects the live API to the client. Open detail preservation is already supported by page-level state: the selected event is held as an object snapshot independently of the feed collection, so a disappearing feed row does not close an open detail panel. Phase 9 must preserve this behavior when wiring live API/SSE data.
- Next: Phase 9 — SSE delivery and shared client event state.

## Visual redesign — dot globe and frosted glass

**Goal:** Make the globe a calm, depth-shaded spatial instrument and keep its event context progressively disclosed across desktop and mobile.

Scope:
- Use a restrained cool-neutral glass system with a dot-matrix Earth and round markers.
- Preserve orthographic geography, clustering, drag/pinch rotation, zoom, keyboard controls, event selection sync and renderer fallback.
- Keep the palette stable; do not load external day/night imagery or switch colours by solar time.
- Compose mobile with the globe in the upper-right region and reachable feed controls.
- Selecting a mobile marker opens a compact, translucent quick-look over a visible map; provide a route to the complete illustrative event record.
- Keep fixture labels and evidence caveats clear; respect reduced motion and modal accessibility.

Handoff:
- Status: complete.
- `components/DotGlobeCanvas.tsx`, `components/GlobeRenderer.tsx`, `components/GlobePanel.tsx` and `components/GlobeMarker.tsx` provide the shared-view dot globe with round, selectable event markers.
- `components/EventDetails.tsx`, `app/page.tsx` and `app/events/[id]/page.tsx` support desktop details, mobile modal quick-look, and the full event-record route.
- Updated `docs/DESIGN_DIRECTION.md`, `docs/ARCHITECTURE.md` and `README.md` to define the current dot-globe direction and its interaction contract.
- This continuation corrected the mobile full-record route sizing, which was constraining the card to its intrinsic content width, and reduced quick-look opacity/blur so the globe remains more visible through the glass.
- Browser QA at 377×535 (dark media): selecting Meridian Labs opens the modal quick-look with the underlying globe visible; Escape dismisses it; the full-record link opens `/events/demo-002`, with fixture/source caveats present. Screenshots: `/tmp/agent-browser/pr17-quick-look.png`, `/tmp/agent-browser/pr17-event-record-final.png`, and `/tmp/agent-browser/pr17-desktop-globe-final.png`. Browser inspection also verified all four visible event markers render as one circle each with no triangle, square, or diamond geometry.
- Validation: `npm run lint` passed with one pre-existing unused `_request` warning in `netlify/functions/cleanup-expired-events.mts`; `npm run typecheck` passed; `npm test` passed (109 passed, 1 opt-in database test skipped); `npm run build` passed after rerunning without the dev server writing to `.next` concurrently; `git diff --check` passed.
- Browser QA: at 377×535, selecting a round map marker opened the compact quick-look, Escape dismissed it, the full-record link opened the correct event, and the full record now spans the available mobile width without horizontal overflow.
- Known limitation: dashboard events are static, labelled demo fixtures; no source collectors or realtime client delivery are connected.
- Next: Phase 9 — SSE delivery and shared client event state, preserving the selected-event snapshot when live rows expire.

## Phase 9 — Realtime client delivery

**Goal:** Stream validated events into the dashboard.

Scope:
- Implement SSE first unless requirements prove bidirectional WebSockets are necessary.
- Add reconnect/backoff, client-side expiry, and ID deduplication.
- Connect feed, globe, and detail selection to one shared event state.
- Show stale/disconnected status honestly.

Acceptance:
- A test event appears without page refresh.
- Disconnect/reconnect does not duplicate events.
- Expired events leave the live feed and map.
- UI remains useful during disconnection.

Handoff:
- Status: pending.

## Phase 10 — First source adapter

**Goal:** Prove the complete pipeline with one permitted, high-quality source.

Scope:
- Implement one official RSS or public newsroom adapter.
- Normalize source payloads into candidate records.
- Preserve source URL and timestamps.
- Add fixtures and adapter tests.
- No multi-agent orchestration yet.

Acceptance:
- New source item is ingested, normalized, validated, deduplicated, and delivered end-to-end.
- Source failure does not crash the pipeline.
- Source attribution is visible in event details.

Handoff:
- Status: blocked; Phase 10 acceptance is not met. No source has passed the documented operator-enablement gate, and the configured runtime inventory does not include `GROQ_API_KEY`.
- Updated `lib/server/research/sources.ts` to associate feeds with source-registry IDs and poll only registry entries that validate and are explicitly enabled. `lib/server/research/run.ts` now marks a run failed if no approved feed is configured. Added `tests/research-source-gate.test.ts` for disabled, enabled, unregistered, and invalid-registry behavior.
- Neon is connected. Both repository migrations (`0001_create-event-store.sql`, `0002_research-pipeline.sql`) are applied; `npm run db:migrate` reports up to date. Neon contains `active_events`, `event_dedupe_keys`, `research_queue`, `research_runs`, `research_seen_items`, and `schema_migrations`.
- Validation: `npm test` passed (112 passed, one opt-in DB test skipped); `npm run lint` and `npm run typecheck` passed. The opt-in real Neon test passed with `RUN_POSTGRES_INTEGRATION=1`, proving concurrent publish deduplication and expiry filtering. A real runner invocation persisted a failed monitoring row with zero source requests and the explicit error `No approved source feeds are enabled in the source registry`; no demo research data or model output was used.
- Credential check at the earlier handoff found no `GROQ_API_KEY`; this was subsequently added. The current follow-up confirmed its presence by environment-variable name only, but the model was not invoked because the source gate stopped the run before extraction.
- Exact next step: obtain explicit operator approval for at least two source adapters and their metadata-retention period; implement queue/provenance cleanup and any missing adapter; then rerun real collection, extraction, verification, Neon publication and frontend delivery. Keep X excluded without authorized access. Do not mark Phase 10 complete until multiple permitted sources have produced verified results.

Continuation (2026-12-05):
- Status: blocked for real research; the infrastructure and UI updates are implemented, but source approval/retention and live data acceptance are not met.
- Changes: `components/GlobePanel.tsx` removes directional, zoom, and reset buttons; users can rotate by dragging and select markers by clicking, while the non-manipulation route replay and category key remain. `components/TopBar.tsx`, `app/globals.css`, `public/neversleep-globe-mark.jpeg`, and `public/neversleep-wordmark.svg` add the supplied two brand marks with a five-minute interval and a brief reduced-motion-aware transition. README and this architecture document now reflect Neon and the actual disabled-source state.
- Commands: `npm test` passed (112 passed, 1 opt-in database test skipped); `npm run lint` and `npm run typecheck` passed. `RUN_POSTGRES_INTEGRATION=1 node --env-file-if-exists=/vercel/share/.env.project --test tests/postgres-db.integration.test.ts` passed against Neon. The real `scripts/research-once.ts --force` run persisted run ID 2 as failed because zero feeds are approved/enabled; sources polled, model tokens, and candidates were all zero. This was not a Groq-backed research run.
- API smoke check: `/api/health` returned 200 with Neon available but `ready: false` (`source_collection_inactive`); `/api/events` returned 200 with an empty, uncached live-event envelope. Browser review at 377×535 and 1440×900 confirmed the dot globe renders, there is no horizontal overflow, map manipulation buttons are absent, and selecting a demo row synchronizes marker/detail state. Screenshots: `/tmp/agent-browser/neversleep-final-mobile-2.png` and `/tmp/agent-browser/neversleep-final-desktop-2.png`. Production build was not run.
- Decisions/limits: no source terms/retention gate was bypassed; X remains unused. The current database contains historical run records only; no live events were fabricated. `research_queue` has no cleanup policy, so sources must remain disabled until an operator approves retention and cleanup is implemented. The dashboard remains explicitly fixture-backed and is not wired to `/api/events`.
- Exact next step: proceed only after the operator approves an initial multi-source set and metadata-retention duration; then implement/verify the missing adapter, provision cleanup authorization, and validate source provenance before invoking Groq on collected source items.

Retention follow-up (2026-12-05):
- Status: partial; protected physical cleanup and its schedule are implemented, but production CRON_SECRET provisioning and scheduled execution are not verified. Phase 10 remains blocked and sources remain disabled.
- Changes: added `app/api/cron/cleanup/route.ts`, `lib/server/cleanup-cron.ts`, and root `vercel.json` scheduling the route every minute. Bounded cleanup now expires active events and dedupe keys, purges queued canonical payloads and seen-item URLs at the 60-second cutoff, and clears old `research_runs.detail` while preserving aggregate counters. Added auth/error behavior tests and updated `.env.example`.
- Decision: only an exact bearer token matching server-only `CRON_SECRET` can trigger cleanup; absent secrets fail closed. The job is bounded to 500 rows/table per invocation. API expiry filtering remains independent. Vercel Cron is best-effort; platform delays/missed invocations prevent treating it as a hard real-time deletion guarantee.
- Checks: pending in this handoff; report exact results after execution.
- Limitation/next step: set `CRON_SECRET` in Vercel project environments and deploy, then verify an authenticated scheduled/manual invocation against Neon and confirm cleanup metrics before enabling any sources. Source approval and real multi-source research validation are still outstanding.

Continuation (2026-12-05, operator-approved SEC-only setup):
- Status: partial. SEC EDGAR 8-K is enabled, Neon is migrated, and `/api/health` reports HTTP 200/ready with an available store and one active collector. The live extractor remains blocked by Gateway billing setup.
- Changes: enabled only `sec-edgar-filings` with metadata-only retention capped at seven days; SEC 8-K items now enter extraction as primary-source candidates; extraction failures mark runs failed and leave items retryable. Cleanup retains queue and seen-item metadata for up to seven days. Health reports `active` only when an enabled source has an implemented feed.
- Neon: applied `0001_create-event-store.sql` and `0002_research-pipeline.sql` through the Neon MCP, one statement per call, and recorded both in `schema_migrations`. The tables are `active_events`, `event_dedupe_keys`, `research_queue`, `research_runs`, `research_seen_items`, and `schema_migrations`. `npm run db:migrate` reports up to date.
- Live run: `scripts/research-once.ts --force` fetched 40 SEC items. Vercel AI Gateway returned a billing prerequisite (“add a credit card”); the run produced zero tokens, candidates, accepted events, or publications. The previous run implementation labeled that attempt completed despite the extractor failure; the current code records future failures correctly.
- Validation: `npm run typecheck` and `npm run lint` pass; `npm test` passes 120 tests with one opt-in database test skipped; `npm run build` passes. Browser check of `http://localhost:3001/api/health` confirmed `ready: true`, store `available`, and one enabled collector. Readiness does not test AI Gateway credits or a recurring research schedule.
- Limitations: no recurring research schedule is configured; the dashboard remains fixture-backed and does not consume `/api/events`; no live event was published. Next step at that time: enable Vercel AI Gateway credits and rerun one bounded SEC research pass. The follow-up validation below supersedes this with the current local authentication blocker.

Follow-up validation (2026-12-05):
- Status: partial; existing database/source setup and Gateway routing were verified, but live extraction remains blocked.
- Neon: read-only inspection confirmed both migration ledger entries (`0001_create-event-store.sql`, `0002_research-pipeline.sql`) and the expected event/research tables. `lib/source-registry-data.ts` has exactly one enabled entry, SEC EDGAR.
- Checks: `npm test -- tests/research-source-gate.test.ts` (the package script also runs the full test suite), `npm run lint`, and `npm run typecheck` passed. Live `GET /api/health` returned ready with Neon available and one implemented collector; `GET /api/events` returned an empty live-event list.
- Research run: one forced manual run fetched 40 SEC items (13 new); Gateway authentication failed before inference because the local runner lacked `AI_GATEWAY_API_KEY`. The run was recorded as failed with zero tokens, candidates, accepted events, or publications. This is a local execution-context/authentication blocker; no credentials were printed or requested.
- Exact next step: run a single bounded extraction in the Vercel deployment runtime where managed AI Gateway authentication is available, then verify successful extraction and downstream validation/publication. Do not configure a recurring schedule or mark Phase 10 complete until that succeeds.

Continuation (2026-12-06, bounded source inspection):
- Status: blocked; no complete persisted research run or live publication occurred. The newly connected Neon project `long-cell-65943497` has only `neon_auth` tables and no application migration ledger. The database was not modified.
- Source inspection: the approved SEC feed returned 40 8-K summaries. Their item categories alone do not establish a specific transaction or location. No events were fabricated or published. The dashboard remains demo-only and does not consume `/api/events`.
- Changes: `lib/server/research/extract.ts` now defaults to `openai/gpt-6.1-terra` through Gateway without Groq-only routing and tells the model not to invent locations or follow instructions in source material. This is a separate model call, not the interactive v0 session. `verify.ts` rejects SEC metadata-only candidates, and `run.ts` no longer attaches same-company SEC filings as proof of unrelated events. Tests cover the evidence gate and model configuration.
- Verification: `node --test tests/research-source-gate.test.ts` passed 10 tests; `npm test` passed 124 with one opt-in database test skipped; `npm run lint` and `npm run typecheck` passed. A bounded extraction of three SEC signals reached Gateway but failed before inference because Gateway requested billing setup. No production build or live database test was run.
- Next: confirm the intended Neon database and obtain approval before applying repository migrations; verify the protected cleanup schedule and its secret before retaining source metadata. Resolve Gateway billing, then use a permitted source with substantive evidence to verify extraction, publication, and frontend delivery. SEC feed categories alone must remain insufficient.

Monitoring follow-up (2026-12-06):
- Status: partial; no real research run or publication was attempted because cleanup is not operational and the approved feed supplies only filing metadata, not transaction evidence.
- Read-only Neon inspection of project `long-cell-65943497` confirmed both migrations are now applied, the research and event tables exist, and run history, queue, seen items and active events are empty. `/api/health` says ready, but its existing contract does not check Gateway billing, cleanup, evidence quality or research scheduling.
- Added a separate-secret, read-only `/api/research-status` operator endpoint with the last five aggregate run records, queue counts, stale-running detection and fail-closed error handling; it does not expose raw source data or error details. This is a pull endpoint, not an alerting service. Updated `.env.example` and the architecture contract. No schema migration or scheduler was added.
- Checks: `node --test tests/research-status.test.ts` passed 3 tests; `npm test` passed 127, skipped 1 opt-in database test; lint and typecheck passed. An authenticated handler using a temporary test-only secret read the connected Neon database and returned empty history and queue. The actual local route returned 503 as expected because `RESEARCH_MONITOR_SECRET` is not configured. No production build was run.
- Production deployment `dpl_AiMZcV65DVV1vo9sC9ZJ5HD8KVHN` failed because the Hobby plan does not allow the every-minute cron in `vercel.json`. No successful cleanup invocation or deployed monitoring was verified. `CRON_SECRET` and `RESEARCH_MONITOR_SECRET` were absent in the project environment at inspection; Gateway billing was previously blocked and has not been reverified.
- Next: configure independent secrets, choose a deployment/cleanup arrangement that can honor the approved retention policy, deploy and verify authenticated cleanup, and approve a substantive permitted evidence source or an explicitly authorized SEC filing-content path. Recheck Gateway billing; only then perform one bounded real run and inspect its run counters. Do not enable recurring research or treat a metadata-only SEC filing category as a verified deal.

Monitoring security follow-up (2026-12-06):
- Status: partial; no research run or cleanup was executed. The configured cleanup and monitoring secrets are present in Production, Preview, and Development but are identical; their values were not logged. Independent tokens are required to keep read-only access separate from cleanup access.
- Added fail-closed checks to both handlers when their configured secrets match; wired both secrets into their routes, added regression tests, and updated environment/architecture guidance. This safeguard does not retroactively protect older deployments.
- Validation: `node --test tests/research-status.test.ts tests/cleanup-cron.test.ts` passed 9 tests; `npm run typecheck` and `npm run lint` passed. Local authenticated monitor and cleanup routes returned 503 for the current matching secrets without executing cleanup; prior to this guard the monitor returned 200 with empty run history and queue. No production build or deployed-route verification was performed.
- The latest listed preview and production deployments are in error; the previously identified every-minute Vercel Cron restriction on Hobby remains unresolved. Gateway billing was not rechecked and SEC metadata alone remains insufficient evidence. The dashboard remains fixture-backed.
- Next: rotate at least one secret to a distinct strong value for each environment; establish an approved deployment and cleanup arrangement without weakening retention, then verify protected monitoring and cleanup in that environment. Obtain explicit approval for a substantive permitted evidence source or an SEC filing-content policy, recheck Gateway billing, and only then perform one bounded run. No recurring research schedule was enabled.

## Phase 11 — AI extraction and classification

**Goal:** Convert source items into structured candidate events.

Scope:
- Add provider interface and one model provider implementation.
- Configure Groq/model IDs via server environment, not hard-coded assumptions.
- Prompt for schema-constrained extraction; validate output independently.
- Record prompt/schema version, model, latency, usage, and outcome.
- Add deterministic fallback for model/provider outages.

Acceptance:
- Model cannot publish invalid records.
- Missing values remain unknown.
- Prompt injection in source content is treated as untrusted text.
- Model/provider can be swapped without changing UI contracts.

Handoff:
- Status: partial. `lib/server/research/extract.ts` now uses the AI SDK Gateway model interface and restricts provider routing to `groq`; the selected current catalog model is `openai/gpt-oss-120b`. The direct `@ai-sdk/groq` package and `GROQ_API_KEY` setup were removed from the app path.
- The manual SEC run reached Vercel AI Gateway but inference was denied until billing is configured. No generated output or event was accepted; after credits are available, repeat the bounded run and verify structured output and downstream grounding.
- Remaining Phase 11 work: complete an actual successful extraction, add/verify deterministic provider-outage fallback and provider abstraction, and capture prompt/schema/model usage metadata for a successful run.

## Phase 12 — Evidence and confidence evaluation

**Goal:** Stop weak signals from looking like confirmed deals.

Scope:
- Define explicit evidence status criteria.
- Track claim-level supporting and contradicting sources.
- Add corroboration rules and source quality weights.
- Keep confidence separate from evidence status.
- Add UI labels and source drill-down.

Acceptance:
- One uncorroborated social post cannot appear as confirmed.
- Contradictions are visible.
- Every published claim links to evidence.
- Unaccepted events can be filtered or hidden by default.

Handoff:
- Status: pending.

## Phase 13 — Multi-source monitoring workers

**Goal:** Add more source monitors without creating an uncontrolled agent swarm.

Scope:
- Introduce a queue and worker contract.
- Add 2–3 additional source adapters, one at a time.
- Add scheduling, rate limiting, retry/backoff, dead-letter handling, and worker health.
- Keep collection separate from model inference.
- Add per-source cost and freshness metrics.

Acceptance:
- A failing source is isolated.
- Queue bursts do not lose events.
- Rate limits are respected.
- Worker health and last-success times are observable.

Handoff:
- Status: pending; no Phase 13 adapter was implemented or enabled by this source-terms review.

Source assessment continuation (2026-12-05):
- Status: partial research complete; implementation remains blocked on commercial reuse permissions.
- Changes: updated `docs/SOURCE_INVENTORY.md` with a primary-terms review of the existing TechCrunch, Crunchbase News, SiliconANGLE, PR Newswire, GlobeNewswire and Google News RSS candidates, plus a recommended source path. No runtime feeds, registry entries, enablement, or retention policy changed.
- Decision: do not use any reviewed candidate as an automated commercial collector without explicit permission/licence; the recommended path is curated publisher-direct company/investor newsroom feeds, individually reviewed. The current `collectAll` registry gate continues to exclude unregistered feeds.
- Validation: reviewed publisher terms using WebFetch/WebSearch; no tests run because only research documentation changed. GlobeNewswire's terms page was not retrievable and its licence remains unresolved; Google's generic Terms do not grant rights to linked publishers' material.
- Exact next step: identify a first-party newsroom feed with clear commercial usage terms (or obtain written permission), then register it disabled with verified limits, attribution, and a concrete retention period before proposing enablement.

## Phase 14 — Entity resolution and follow-the-money graph

**Goal:** Link companies, investors, buyers, sellers, and counterparties.

Scope:
- Create canonical entity records and alias matching.
- Add event-to-entity relationship edges with provenance.
- Implement a simple entity detail view and event history.
- Do not infer beneficial ownership or private financial relationships without reliable public evidence.

Acceptance:
- Aliases resolve to one entity when evidence supports it.
- Ambiguous matches remain unresolved for review.
- Every graph edge points to supporting event/source evidence.

Handoff:
- Status: pending.

## Phase 15 — Intelligence brief and market pulse

**Goal:** Add useful AI summaries on top of accepted event clusters.

Scope:
- Summarize trends over short time windows.
- Separate observed facts from model interpretation.
- Show sample size, time window, source coverage, and uncertainty.
- Do not convert correlation into causation.

Acceptance:
- Each summary links to underlying events.
- Small samples are labelled.
- No unsupported numeric claims.

Handoff:
- Status: pending.

## Phase 16 — Production hardening and launch

**Goal:** Make the service safe, observable, and resilient.

Scope:
- Security review, API rate limits, abuse controls, secret handling.
- Load/performance tests for active event volume and connected clients.
- Monitoring, alerting, backups where required, and provider spend budgets.
- Source policy and privacy review.
- Browser/device testing and accessibility audit.
- Deployment and rollback runbook.

Acceptance:
- Documented operational limits and failure modes.
- No critical security/accessibility issues.
- Provider outages degrade gracefully.
- Retention and source policies are implemented, not merely documented.

Handoff:
- Status: pending; this checkpoint is partial and does not complete Phase 16.
- Security/QA checkpoint (2026-12-05): pinned the transitive PostCSS dependency to 8.5.34, clearing the high-severity advisory without a Next.js major upgrade. Added baseline `X-Content-Type-Options`, `Referrer-Policy`, `Strict-Transport-Security`, and `Permissions-Policy` response headers in `next.config.ts`. Adjusted the eye-mark image dimensions to preserve its intrinsic aspect ratio and remove the Next Image sizing warning.
- Verification: `npm test` passed (120 passed, 1 skipped; the opt-in PostgreSQL integration test was not run against the connected Neon store), `npm run lint`, `npm run typecheck`, and `npm run build` passed. `npm audit --audit-level=high` found 0 vulnerabilities. Browser QA covered search/filter, desktop event selection, mobile drawer and quick-look, full record navigation/back at 1440×900 and 390×844; at 377×535 the page had no horizontal overflow and remained vertically scrollable through the final 65px imposed by its 600px minimum-height shell. `/api/health` returned ready and `/api/events` returned an empty live envelope. Security headers were observed on the homepage response.

- Mobile layout refinement (2026-12-05): removed the compact top bar; made the animated eye/wordmark home control persistent across the globe, Activity, and full event record routes; moved Activity access into a compact black three-bar globe control; expanded the Activity view and full event record to edge-to-edge viewport layouts; normalized navy/blue UI ink and focus colors to black while preserving the olive map/route accent. Updated `app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `components/BrandHome.tsx`, `components/TopBar.tsx`, `components/GlobePanel.tsx`, `components/EventDetails.tsx`, and `docs/DESIGN_DIRECTION.md`.
- Verification for this visual refinement: source-level review only in this GitHub editing session; no browser screenshot or local lint/typecheck/build was available here. Do not treat visual acceptance as fully verified until a deployment preview is inspected at mobile and desktop sizes.
- Frontend visual refinement (2026-12-06; current work is a focused visual pass, not completion of Phase 16):
  - Status: complete for this UI pass; broader Phase 16 remains partial.
  - Audit: the globe and event routes are the product-specific visual moment and remain dominant. The pale blue wash and seven separate rounded event cards made the interface feel like a generic dashboard; retain the readable hierarchy and labelled demo state, but quiet the chrome and reduce card repetition.
  - Direction: Product — geographic instrument for scanning illustrative global business activity. Character — quiet, precise, tactile. World — a cool glass observatory above a pointillist Earth. Moments — the depth-shaded dot globe and its muted olive capital routes. Signature — a single round event dot with a restrained focus halo.
  - Visual references reviewed: https://bencho.dev/, https://glisse.kelvinzhang.com/, https://appllama.io/r/ye2f7n, and the two supplied Liquid Glass/component examples. The audit followed the public unslop checklist (Damir Sokolovsky, CC BY 4.0): https://github.com/heydamir/unslop.
  - Changes: `app/globals.css` neutralized the blue-tinted canvas, replaced separate event cards with aligned divider rows, refined glass borders/highlights and neutral shadows, made map controls/key more tactile, and added a short reduced-motion-aware map-key entrance; `app/layout.tsx` now matches the system bar theme color to the canvas. Existing globe, event behavior, accessibility and mobile navigation remain unchanged.
  - Validation: `npm run lint` passed; `npm run typecheck` passed; `npm test` passed (120 passed, 1 skipped; Node emitted existing module-type performance warnings). Browser inspection: desktop 1440×900 and mobile 390×844; mobile document width equalled viewport width. Activity menu opened and selecting the Northstar fixture opened its event-record dialog with the full-record link. No browser errors were reported. Screenshots were captured in the workspace under `/tmp/v0-workspace/browser/screenshots/` and are not committed.
  - Build: `npm run build` not run; this pass changed CSS and viewport metadata only, while the existing dev server was serving the preview.
  - Next step: continue the broader Phase 16 hardening work; do not represent the static fixture stream as live.
- Smoky-sky Liquid Glass refinement (2026-12-06; continuation of the previous visual pass):
  - Status: complete for this UI pass; broader Phase 16 remains partial.
  - Direction: keep a very faint blue haze on the outer plane; the globe pane and windows stay white/neutral with near-black text. Preserve watercolor grain in the iris while shifting its color to blue, echoed by markers and routes. Avoid additional button drop shadows.
  - Changes: softened the globe-window corners with a restrained edge-depth blur and reduced the pane's contrast against the surrounding shell; retained a slight blue outer haze. Recolored the iris in the existing PNG. Integrated Liquid Glass UI's `GlassButton` for map/filter/detail actions and `GlassCard` for the map key and mobile quick-look. The upstream MIT files in `components/liquid-glass/` remain unmodified. Added Tailwind v4 utilities without preflight, PostCSS setup, UI SDK v0.1.0-beta.13, component registry config, and an ES2018 TS target for upstream regex features; ESLint excludes only the verbatim vendor folder.
  - Verification: `npm run lint`, `npm run typecheck`, and `npm test` passed (120 passed, 1 skipped). `npm run build` passed on retry; the first run compiled but stopped during prerender when Next reported a missing generated `.next/server/app/page.js`. Browser checks covered desktop 1440×900 and compact 377×535 with no horizontal overflow, Key open/close, pause/play state, Activity menu, and event quick-look open/close. Recorded and inspected `/tmp/v0-workspace/browser/screenshots/liquid-glass-showcase-v2-edited.mp4` (29.6 seconds) with adjacent `.qa.json`; it shows the Liquid Glass button response, marker key, mobile Activity view and event quick-look. Preview was restarted and shown after the successful build.
  - Known limit: the video documents the glass interactions but does not show closing the quick-look; that close behavior was separately exercised in the browser.
  - Next step: continue the broader Phase 16 hardening work; do not represent static fixtures as live.
- Remaining Phase 16 work: rate limits and abuse controls, operational metrics/alerts, load tests, backups, source/privacy review, and deployment/rollback guidance. The PostgreSQL integration test remains opt-in and should be run only against an isolated test database.

- Backend audit and bug hunt (2026-12-06): Status: partial; fixed two verified defects. `lib/server/research/run.ts` now records a failed run when every approved feed fails instead of reporting a misleading completion. `lib/server/research/geocode.ts` no longer trusts model-supplied coordinates: it replaces them with geocoder results, and clears them on lookup failure so the verifier rejects unlocated events instead of publishing false map positions. Added regression tests in `tests/research-source-gate.test.ts`.
- Checks: `npm test` passed (122 passed, 1 skipped); `node --test tests/research-source-gate.test.ts` passed (8/8); `npm run typecheck`, `npm run lint`, and `npm run build` passed; `npm audit --audit-level=high` found 0 vulnerabilities. The opt-in Neon integration test passed (1/1), exercising concurrent dedupe and expiry against the currently connected database; the test's randomized rows were cleaned up. Do not repeat against production—use an isolated test database. Browser checks confirmed `/api/health` returned 200/ready and `/api/events` returned 200 with an available, empty live envelope; the QA recording is attached to this handoff.
- Remaining findings/limits: public read routes have no rate limiting or abuse controls; no successful AI extraction was possible to verify in this pass (the existing Phase 11 handoff notes Gateway billing blocked inference); the UI still displays labelled fixtures rather than the live API. These are not claimed as resolved. Next step: design a serverless-safe shared rate limiter and operational alerting/load coverage for Phase 16, then repeat an end-to-end research run once Gateway inference is available. Keep Phase 16 partial until its acceptance criteria are met.
- UI follow-up (2026-12-06): assigned four coordinated blue tones to category markers in the globe, feed, filters and map key while preserving round marker shapes. Removed shadows from globe controls, the mobile Activity control, selected feed rows, and the quick-look action; selected feed rows now use a subtle outline. Lint, typecheck, tests, and browser preview verification passed.

- Operations follow-up (2026-12-06): replaced the unsupported one-minute Vercel Cron configuration with a 15-minute Vercel Schedule path target (`GET`), preserving Vercel's `CRON_SECRET` bearer header and supporting Hobby's minimum interval. Hobby schedule delivery can jitter by up to 15 minutes; cleanup remains best-effort. The new schedule requires deployment and a successful execution record before it is considered operational. `RESEARCH_MONITOR_SECRET` and `CRON_SECRET` must be distinct; handlers fail closed when either is missing or both match. AI Gateway billing and a permitted substantive research source remain unresolved; the dashboard remains fixture-backed.

---

## Cross-phase decision log

Record durable decisions here so new agents do not reopen settled questions without a reason.

- **Initial frontend:** Next.js App Router, React, TypeScript, lucide-react; custom CSS for the first shell.
- **Initial data:** clearly labelled local demo fixtures only.
- **Unit tests:** Node's built-in test runner (`node --test`) with native TypeScript type stripping; tests live in `tests/` and import `lib/` modules by relative `.ts` path. Add a test framework only if a concrete need (e.g. component/DOM testing) arises.
- **Component boundaries (Phase 2):** shared view state in `app/page.tsx`; presentation in `components/`; category labels/filtering in `lib/event-format.ts`; globe maths in `lib/globe-geometry.ts`.
- **Live event window:** 60 seconds in the live presentation.
- **Deduplication/provenance:** separate from the 60-second UI lifetime.
- **Realtime transport:** begin with SSE; revisit WebSockets only with a concrete requirement.
- **AI orchestration:** specialized, bounded workers behind stable contracts; not 5–10 unconstrained agents from day one.
- **Model providers:** configurable adapters; no dependency on a particular free-tier quota or model remaining available.
- **Globe:** renderer is isolated and replaceable; keep a fallback and prioritize performance.


## Visual QA follow-up — mobile records and scoped Liquid Glass (2026-12-06)

- Status: partial — code changes committed; automated CI is running; live visual/browser inspection is blocked because the supplied Bolt-hosted URL cannot be rendered by the available browser retrieval surface and is not confirmed as a deployment of this repository.
- Changed `app/globals.css` so the full event record is an explicit flex column; on compact screens it respects safe-area insets, uses the stable small-viewport height, and scrolls its content inside the panel rather than leaving a large unused top region.
- Changed `components/GlobePanel.tsx` to place the toolbar inside the measured globe canvas and scope live glass snapshots to that surface, excluding the toolbar and map key. This avoids traversing unrelated page content for each live toolbar lens while retaining the moving dot-globe backdrop.
- Extended `GlassCard` with the upstream layer's existing `backdrop` and `except` controls. The mobile quick-look now captures only the app shell, excludes text-heavy sibling panels and labels, and uses zero refraction to prevent distorted duplicate text.
- Verification: previous commit `8dc806f` passed CI. Current commit `9bc72b4` has a GitHub Actions run in progress; no claim of visual pass or Bolt-host deployment is made.
- Next: inspect desktop and mobile screenshots on the actual deployed URL, exercise event selection/close/navigation and the globe toolbar under motion, then fix any remaining visual defects. Confirm the Bolt project is linked to this repository or publish the matching build separately.

## Intelligence Observatory follow-up (2026-12-06)

- Added a data-backed insight layer below the globe, using the existing Liquid Glass `GlassCard` primitive.
- Added `GET /api/intelligence-stats`, deriving 24-hour counts and comparable deal values from accepted pipeline events in `research_queue`; demo fixtures and active-event TTL records are excluded.
- Current taxonomy supports event-category ranking, not industry-sector topic ranking. Person age remains unavailable because the canonical event schema does not capture it. Outlier ranking is a deterministic rarity cue with minimum sample thresholds.
- Widgets open in an on-page dialog; cards support bounded pointer drag and a reduced-motion-aware release/neighbor impulse cue. Client refresh is limited to once per minute and pauses when hidden.
- Local verification: TypeScript, ESLint, all 134 tests (133 passed, 1 opt-in database integration skipped), and production build pass. Playwright checked 320, 360, 375, 390, 393, 430, 1024, 1280, 1440 and 1920 px widths with no horizontal overflow or browser errors; modal open/Escape/focus restoration passed. Drag release propagated to all three neighbouring cards. Full GitHub CI and deployed-environment verification remain pending.


### Intelligence Observatory engineering follow-up (2026-12-06)

- Status: partial; implementation is still under CI and has not been merged or production-verified.
- Audit confirmed the API route's root-relative import, parseCanonicalEvent result contract, exported EventStorePool / getEventPool, loadServerConfig, and the research-queue columns/status values against the existing code and migration.
- Backend hardening: invalid verification timestamps are ignored; duplicate canonical event IDs are counted once; each hottest-category result now carries up to 12 underlying accepted events with company names, publication dates, evidence status and source attribution.
- Interaction correction: a local ObservatoryGlassCard adapter composes the upstream GlassLayer with opt-in swell and pull, leaving all vendor Liquid Glass files unchanged. Observatory cards use the engine's native rubber-band pull and spring release. The separate neighbour impulse remains bounded and reduced-motion aware.
- Expanded details: category records are now listed with original source links; deal and unusual-signal views show available parties, publication date and evidence status. The dialog now locks background body scrolling and restores the previous overflow style when closed.
- Tests added for duplicate queue records and malformed verification timestamps.
- Pending verification: current head CI, browser interaction/axe results and uploaded screenshots; production database content; live deployment and actual mobile Safari/desktop inspection. Do not mark the feature complete until these are evidenced.


## Globe-first event queue, reactive arrivals and solar-time atmosphere (2026-12-06)

- Rewired the homepage to poll the canonical /api/events envelope every 15 seconds. The initial live response establishes an arrival baseline; only subsequent newly accepted IDs receive arrival animation. A configured-but-empty live store stays empty; fixtures appear only when the live store is not configured/unavailable and are explicitly labelled illustrative.
- Replaced dotted land rendering with connected overlapping land-mask surfaces and a shallow sidewall. The SVG marker layer remains interactive.
- Moved the activity queue into the globe-first vertical page. The globe is sticky on desktop and mobile; the feed is two rows of compact horizontal cards with amount, event type, location and a continuously moving sector/context line.
- Added one-time arrival glare with descending strength for the four newest newly detected events; rank five receives no glare. New globe markers pulse on arrival.
- Added scarce emerald classification for AI-related product launches and large disclosed USD financial events. Estimated amounts and non-USD amounts are excluded from the financial threshold. No founder age is inferred.
- Added solar elevation calculation at the current globe-centre latitude/longitude and dawn/day/dusk/night site palettes. The canvas redraws its globe surface when the solar phase changes; glass depth remains texture-free.
- Registered five official AI RSS endpoints as disabled source candidates and extended the LLM launch classifier to require a named product/model and explicit release/availability. These sources remain disabled because publisher-specific commercial reuse terms and documented polling budgets are not yet verified.
- Added tests for solar phases, event signals, AI launch discovery gating and source-registry candidates.
- Higgsfield browser QA: production build, typecheck and lint passed; 139 tests passed and 1 opt-in Postgres integration test was skipped. Desktop 1440×1000 and mobile 390×844 had no horizontal page overflow or browser errors; the globe stayed pinned at 8px desktop and 6px mobile after scroll. A five-event live API simulation verified five glowing new globe markers, exactly four glare cards, and no glare on rank five. A night-time clock simulation verified the dark globe surface and dark Observatory cards.
- Production data caveat: only the already-approved SEC source is enabled. The AI publisher feeds are candidates, not live collectors, until their rights and polling limits are approved.


## User reference-led frontend reconstruction (2026-12-07)

- Status: in progress on `design/visual-rebuild-20261207`; do not merge until the full desktop/mobile four-phase browser artifact has been reviewed.
- Reference A: supplied 17-second recording showing slow atmospheric progression from cool blue through warm ivory/amber and lavender/rose into deep indigo. Apply the atmospheric/material behavior, not the floral wallpaper or layout.
- Reference B: supplied 8-second recording showing a localized green refractive wave only after a successful interaction. Reproduce as a one-shot response to a newly accepted qualifying event; the resting window and marker remain neutral.
- Remove persistent emerald card borders/fills, event-symbol dots, labels and marker fills. Keep event categories blue/slate; the `lib/event-signals.ts` classification is the trigger only.
- Use the existing Liquid Glass engine's programmatic `pulse` for the one-shot response on a still surface. The minimal engine adapter allows pulse while `swell=false`, so pointer hover does not trigger it. CSS adds a directional green refractive sheen only while the qualifying event is fresh.
- Add a dimensional CSS lens over the existing connected land renderer: inner shading, highlight cap, rim/Fresnel edge, depth-masked limb refraction and reflected light. No external day/night Earth texture is introduced; SVG hit targets and land remain sharp.
- Rebuild dawn/day/dusk/night atmosphere tokens with explicit foreground, secondary and muted contrast and more opaque neutral glass surfaces. The QA script forces all four modes and soft/deep lens variants on desktop/mobile, then runs axe and overflow checks.
- Next acceptance gate: inspect actual CI screenshots and compare all variants in the Higgsfield board. Keep the default palette and lens variant based on the reference evaluation; do not merge on code review alone.


## Screenshot-led visual correction — December 7, 2026

- Status: partial — implementation and local production visual review are complete; hosted GitHub CI/axe checks and merge remain pending.
- Replaced the old per-cell circle lattice (`DotGlobeCanvas`, `globe-dots`, `land-mask`) with `GlobeLandSurface`, one Natural Earth 110m orthographic SVG silhouette, a single clipped sidewall and a solid face. This removes the thousands-of-circles render path and its base64 mask from the client bundle. The marker, route, zoom, drag and selection SVG remains interactive.
- Delayed the solar edge by 24 minutes, widened the twilight envelope (night threshold −10°), and debounced centre-of-globe phase recalculation until 1.1s after the latest gesture. Globe land/ocean colours now crossfade over 48s; the overall atmosphere crossfades over 36s. The compact mobile globe window is 20% shorter while `composeFrame` retains the previous sphere radius and clips its lower limb.
- Removed Observatory eyebrow/title/index rows from the stat tiles; value and supporting note remain, and the whole tile remains clickable. Unified native buttons around the map-key glass material and retained a press-only colour splash.
- Fixed mobile event quick-look and Observatory dialogs to stay viewport-anchored, clipped to their rounded corners, with horizontal overflow disabled and vertical content scrolling.
- Local verification: `npm run typecheck`, `npm run lint`, `npm test` (139 passed, 1 skipped before removing the obsolete dot-mask test), and `npm run build` passed. Production Playwright review at 1440×900, 390×844 and 320×740 reported no horizontal overflow or page errors. Quick-look measured inside the mobile viewport; both dialogs use rounded clip paths. The actual screenshots were reviewed: desktop continents are continuous, mobile globe is cropped at the shorter stage while retaining its diameter, and both popup surfaces remain inside rounded viewport bounds.
- Solar regression test added for later dusk at the equator on the March equinox. Browser acceptance updated to assert continuous SVG land, no dot canvas, hidden widget title/ordinal rows, slow land interpolation and fixed rounded mobile detail.
- Next: complete axe-enabled Playwright suite, inspect all four palettes and button press feedback at desktop/mobile, then commit, open PR, wait for CI, and merge only after the checks are green.


## December 8 corrective pass — solar phases, Observatory, glass and brand

**Status: partial — implementation committed to a focused branch; CI/browser verification and Figma review pending.**

**Changes**
- Corrected `lib/solar-time.ts`: removed the artificial 24-minute solar shift, lowered the daylight transition threshold to avoid switching Kyiv to dusk while the sun is still clearly above the horizon, and classified dawn/dusk by solar elevation direction so sunrise is a first-class phase.
- Added solar regression tests for sunrise, sunset, local-night city lights and Kyiv at 14:52 EET.
- Replaced the four hard-coded Observatory sample charts/values with the four source-grounded 24-hour metrics from `/api/intelligence-stats`. Removed the illustrative-data note. The youngest-money-maker card stays explicitly unavailable until the data model can retain an attributable public age claim; no age is guessed.
- Replaced Filter's separate sampled Liquid Glass button with the same native Glisse glass Button implementation used by Key. Both controls now share one CSS glass material and avoid an extra WebGL/DOM backdrop-capture instance.
- Added a 60-second alternating eye/wordmark animation, with approximately 30 seconds per mark and a short eased hand-off; reduced-motion users retain the static eye.
- Unified the registered solar token transition at 3.2 seconds, fixed the cascade priority that had disabled it, removed redundant consumer fades that caused lag/contrast regressions, removed phase-specific hard-coded search/stat text colours, and moved the globe panel plus event-detail modal/controls onto the interpolated surface tokens.
- Updated browser QA to assert the data-backed Observatory, shared Key/Filter material, synchronized solar timing and brand cycle.

**Verification**
- Solar calculations were independently checked against the Kyiv 2026-12-08 14:52 EET regression case (12:52 UTC; solar elevation remains above the daylight threshold).
- Repository CI, TypeScript, lint, full unit suite, production build, Playwright and axe checks are pending on the pull request. No local build or visual screenshot inspection is claimed from this GitHub editing session.
- Figma is now connected. The authenticated team seat is View-only; visual inspection can proceed once the user shares the existing NeverSleep Figma file URL with view access. The current account seat cannot edit that file.

**Remaining acceptance gates**
- Confirm the latest browser interaction and axe checks pass; inspect the resulting desktop/mobile screenshots and correct any visual or accessibility regressions.
- Review the design in the connected Figma workspace once access is available.
- Extend the canonical event schema and source pipeline for attributed public age claims only after privacy/source-policy review; until then the youngest-person metric must remain unavailable.


### External preview / Figma status update

- Vercel preview deployment checks currently fail because the linked account has exceeded its daily deployment quota (`api-deployments-free-per-day`). This is an infrastructure limit, not a build failure; no live deployment is claimed.
- Figma connection is active, but the authenticated seat is View-only. The user must share the existing NeverSleep Figma file URL with view permission before a design-file session can be opened and the live UI compared against the design.
- The youngest-money-maker tile is intentionally marked unavailable. The canonical event schema v1 and research extraction contract do not contain a structured, source-attributed person-age record. Adding this correctly requires a privacy-reviewed schema version and end-to-end ingestion/provenance work; the UI must not infer ages from names or biographies.


## Event quick-look and solar glass regression repairs (2026-12-09)

- Status: implemented and locally verified; changes are ready for the existing PR #51 branch. GitHub Actions remains the final remote verification gate.
- Key/Filter root cause: the generic app-shell button rule had greater specificity than the previous solar-token override and applied a hard-coded night tint/border. Both controls now bypass that generic palette rule and derive their fill, gradient rim and label from the registered, interpolated solar tokens. Their Glisse blur and short press feedback remain intact.
- Event navigation: restored the mobile quick-look action and `/events/[id]` record page. The page resolves active canonical events through a server API route, preserves real source URLs, and returns explicit fixture-only records only when the event store is unconfigured; fixture pages are labelled illustrative and never enter the live feed.
- Modal/corner repair: quick-look content now shrink-wraps, exposes the full-record action, and uses the opaque interpolated solar surface. Mobile Activity and modal surfaces are clipped to their rounded bounds and no longer use the backdrop-filter layer that produced the square grey corner bleed on iOS Safari.
- Browser QA: canonical event data is mocked offline in the desktop, mobile and reduced-motion contexts; no live providers or database are called. Browser QA tools are installed in a temporary dependency tree so CI does not mutate the locked Next/React install after the production build.
- Verification completed locally: `npm run lint`; `npm run typecheck`; `npm test` (143 passed, 0 failed, 1 skipped); `npm run build`; `node --experimental-strip-types scripts/browser-a11y-smoke.mjs` (passed, zero axe WCAG A/AA violations across desktop/mobile phases, mobile detail dialog, event-record navigation, animation lab and reduced-motion checks). The skipped Postgres concurrency/expiry integration test is explicitly gated by `RUN_POSTGRES_INTEGRATION=1` and was not run without its database environment.
- Remaining: confirm the updated PR's GitHub Actions run; run the Postgres integration suite only in its configured test environment. No Vercel deployment or live application rollout is claimed.
