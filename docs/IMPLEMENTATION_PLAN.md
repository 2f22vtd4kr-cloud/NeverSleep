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
- Status: partial — implementation merged; verification pending.
- Replaced the original dark neon dashboard with a light paper interface: compact activity feed, geographic globe surface, and event details opened only after selection.
- Globe markers are projected from fixture latitude/longitude; drag rotation, west/east controls, reset, and marker selection are implemented. Coarse hand-drawn land outlines are placeholders for Phase 4.
- Search and event-category filters update both the feed and globe. Filter options are disclosed from a compact control. Event details include expandable evidence/source, capital path, and analysis sections. Desktop uses a side panel; mobile uses a bottom sheet and a separate feed drawer.
- Removed invented KPIs, growth percentages, ticker, simulated system status, glow, gradients, orbit rings, and nonfunctional controls. Demo fixtures are labelled; no live sources or realtime state are implied.
- Files changed: `app/page.tsx`, `app/globals.css`, `app/layout.tsx`, `README.md`.
- Verification: dependency installation, lint, typecheck, production build, and desktop/mobile browser review were not run in this GitHub editing session. A local clone/build attempt was blocked because the execution environment could not resolve github.com. No lockfile was generated.
- Next action: run `npm install`, `npm run lint`, `npm run typecheck`, and `npm run build`; inspect desktop and mobile layouts/interactions, fix any issues, and record actual results before Phase 2.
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
- Status: pending.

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
- Status: pending.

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
- Status: pending.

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
- Status: pending.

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
- Status: pending.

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
- Status: pending.

## Phase 8 — Ephemeral event store and deduplication

**Goal:** Implement the 60-second live window without creating duplicate alert loops.

Scope:
- Add TTL-backed active-event storage.
- Add a separate short-lived deduplication key store with configurable TTL longer than 60 seconds.
- Add expiry cleanup and idempotent publishing.
- Preserve an opened detail view for the current session after the live marker expires, without presenting it as live.
- Document separate provenance/audit retention.

Acceptance:
- Active events disappear after 60 seconds.
- Duplicate source reports resolve to one event.
- Rediscovery during dedupe TTL does not republish.
- Expired records do not appear in active-event API responses.

Handoff:
- Status: pending.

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
- Status: pending.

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
- Status: pending.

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
- Unverified events can be filtered or hidden by default.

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
- Status: pending.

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

**Goal:** Add useful AI summaries on top of verified event clusters.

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
- Status: pending.

---

## Cross-phase decision log

Record durable decisions here so new agents do not reopen settled questions without a reason.

- **Initial frontend:** Next.js App Router, React, TypeScript, lucide-react; custom CSS for the first shell.
- **Initial data:** clearly labelled local demo fixtures only.
- **Live event window:** 60 seconds in the live presentation.
- **Deduplication/provenance:** separate from the 60-second UI lifetime.
- **Realtime transport:** begin with SSE; revisit WebSockets only with a concrete requirement.
- **AI orchestration:** specialized, bounded workers behind stable contracts; not 5–10 unconstrained agents from day one.
- **Model providers:** configurable adapters; no dependency on a particular free-tier quota or model remaining available.
- **Globe:** renderer is isolated and replaceable; keep a fallback and prioritize performance.
