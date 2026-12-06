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
- Do not change shared contracts casually. If a contract must change, update the architecture document and all consumers in the same ph
…[1 chars truncated — re-run with head/grep/tail for full output]…
licies are implemented, not merely documented.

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
