# Never Sleep

**A live view of global economic activity.**

Never Sleep is a visual intelligence platform for discovering business activity: startup funding, acquisitions, partnerships, major contracts, launches, and other economic events.

The interface is centered on a geographic activity surface, a compact event feed, and event details revealed on demand. The long-term product vision includes bounded AI research workers monitoring permitted public sources, corroborating discoveries, and turning them into structured events.

> **Current status:** the canonical event API and Neon Postgres event store are implemented, along with a bounded RSS/Atom collector, source-grounding checks, and a research queue. SEC EDGAR 8-K is the only operator-approved source; it retains metadata only for at most seven days and never stores full filings. The SEC feed's filing categories alone do not establish the facts of a deal and cannot verify an event. Extraction defaults to `openai/gpt-6.1-terra` via Vercel AI Gateway; this is a separate model call, not the current v0 chat session. A bounded extraction attempt was blocked by Gateway's billing prerequisite. The connected Neon database has the application tables, but cleanup is configured through Vercel Schedules every 15 minutes (Hobby runs may be delayed by up to 15 minutes). The cleanup and monitoring endpoints fail closed until CRON_SECRET and RESEARCH_MONITOR_SECRET are configured as distinct values; the schedule has not yet been verified live after deployment. Collection is manually triggered; no recurring research schedule is configured. The homepage polls the canonical event API and adapts accepted records for the globe and activity feed. Clearly labelled demo fixtures are used only when the live event store is unavailable. The Intelligence Observatory is a separate aggregate view over accepted research-queue records; it never falls back to fixtures.

## Intelligence Observatory

The homepage includes four source-grounded insight widgets beneath the globe. The `/api/intelligence-stats` endpoint derives its 24-hour metrics from accepted pipeline events in the existing research queue (not demo fixtures or the short-lived live-event table). It reports the most active canonical event category, the largest comparable funding, acquisition, or commercial-deal amount, and a transparent least-frequent-category signal only when at least four events across two categories are available. Person age remains explicitly unavailable until an attributed, permitted age claim is collected and approved. The widgets refresh periodically, open an accessible on-page detail dialog, and use the existing Liquid Glass components.

## Product principles

1. **Evidence over hype.** Distinguish confirmed facts, credible reports, and unverified signals.
2. **Progressive disclosure.** Keep the default view calm; reveal filters and deeper context on demand.
3. **One event model.** The globe and feed use the same normalized event fixtures.
4. **Ephemeral presentation, controlled retention.** The intended live presentation window is 60 seconds; deduplication and provenance are separate concerns.
5. **Composable implementation.** Small phases preserve shared contracts and architecture.

## Run locally

Requirements: Node.js 22.18+ and npm (the test suite uses Node's native TypeScript support).

~~~bash
npm install
npm run dev
~~~

Open http://localhost:3000.

~~~bash
npm run lint
npm run typecheck
npm test        # unit tests for lib/ (Node's built-in runner; needs Node 22.18+)
npm run build
~~~

## Repository guide

- `app/` — Next.js App Router application and global styles. `app/page.tsx` owns shared view state (search, category filter, selection, mobile feed drawer).
- `components/` — presentational components with typed props: top bar, activity feed, filter controls, event row, feed counts, globe panel/renderer/marker/key, event details, stage heading/footer.
- `lib/` — canonical versioned event schema and validation (`event-schema.ts`), canonical-to-UI adapter (`event-adapter.ts`), source registry contract and disabled seed inventory (`source-registry.ts`, `source-registry-data.ts`), server-only API infrastructure (`server/`), prototype UI event type and demo fixtures (`demo-data.ts`), category labels/filtering (`event-format.ts`), and globe view/projection/clustering math (`globe-geometry.ts`).
- `tests/` — unit tests for `lib/` modules.
- `docs/ARCHITECTURE.md` — stable system boundaries and contracts.
- `docs/SOURCE_INVENTORY.md` and `docs/INGESTION_POLICY.md` — researched source candidates and the rules that must be satisfied before any source is enabled.
- `GET /api/events` and `GET /api/health` — uncached canonical-event API and basic liveness/readiness endpoints using server-only `DATABASE_URL`. Readiness does not verify model billing, cleanup execution, evidence quality, or a research schedule.
- `GET /api/research-status` — read-only aggregate run and queue monitoring, protected by a separate server-only `RESEARCH_MONITOR_SECRET` bearer token; returns 503 when that secret is absent. This endpoint does not run research or send alerts.
- Globe geography uses Visionscarto World Atlas (Natural Earth-derived, BSD-3-Clause), with UN-style boundaries including Crimea within Ukraine.
- `docs/DESIGN_DIRECTION.md` — mandatory visual and interaction direction.
- `docs/IMPLEMENTATION_PLAN.md` — sequential implementation roadmap.
- `AGENTS.md` — instructions every coding agent must read.

## Design direction

The interface is a quiet, precise geographic instrument: a solid, gently extruded dark-grey continent surface inside clean Liquid Glass, with an atmospheric site palette tied to the sun at the globe-facing point. The globe remains sticky while a compact two-row event queue scrolls beneath it. Newly accepted events receive a brief arrival glare and marker pulse; emerald is reserved for AI product launches and materially large disclosed USD events. Mobile marker selection opens a refractive quick-look over the globe, with a separate route for the full event record.

See [docs/DESIGN_DIRECTION.md](docs/DESIGN_DIRECTION.md) before making UI changes.

## Current interface

- Lazy-loaded orthographic globe with 2D solid land silhouettes and a subtle sidewall and an SVG overlay for geography, round event markers, routes and clusters (`d3-geo`, `visionscarto-world-atlas`, `topojson-client`). Markers retain drag/pinch rotation, zoom, keyboard controls, clustering and reset.
- Compact activity feed with search and expandable event-type filters.
- Event detail panel on desktop, translucent quick-look dialog on mobile, and a full `/events/[id]` fixture record.
- Expandable evidence/source, capital path, and analysis sections on the full record.
- The homepage polls the canonical event API. Demo fixtures are shown only when the live store is unavailable and are explicitly labelled; the source registry currently enables SEC EDGAR while official AI product feeds remain disabled candidates pending terms and rate-limit review.

The land canvas and SVG overlay share the same orthographic view. The land mask is rendered as connected surfaces with a subtle sidewall; the SVG keeps marker positions and keyboard-operable controls aligned to the map. The site transitions through dawn, day, dusk and night using solar elevation at the globe's current centre, not the device timezone. No remote Earth texture or grain overlay is used.

## Event data contract

`lib/event-schema.ts` defines canonical event schema version 1 using Zod. Validate untrusted input with `parseCanonicalEvent` or `parseCanonicalEventJson`; both return structured field-path issues rather than throwing. Unknown values must be explicit `null`, objects reject unknown keys, and demo fixture provenance is isolated from pipeline events. The contract records event/entity roles, disclosed/estimated/undisclosed amounts, ISO currency codes, nullable geography and coordinate provenance, distinct event/publication/detection timestamps, a maximum 60-second live window, evidence status, confidence rationale, sources, claims, analysis, and a deterministic `dedupeKey`.

`deriveDedupeKey` creates an exact normalized-name grouping key from event type, entity roles/names, and UTC occurrence date (or `undated`). Schema validation verifies that the supplied key matches those fields. This is deterministic grouping, not fuzzy entity resolution: alias matching is deferred to Phases 8 and 14. Currency validation uses the runtime ICU `Intl.supportedValuesOf("currency")` registry; deployments should use a consistent, supported Node/ICU runtime.

`lib/event-adapter.ts` maps validated canonical events into the `ActivityEvent` UI contract without inventing data. Adapted records are marked as accepted pipeline events; local visual fixtures remain distinguishable. Events without coordinates and event types not represented by the current UI are returned as skipped. Missing values use explicit unknown labels, and `corroborated` is conservatively displayed as `reported`. The homepage consumes the adapter output when the live event store is available.

Evidence-status checks in schema v1 are structural minimums only (source counts/types and distinct publishers). They do not establish source independence, claim-level corroboration, or truth; those evaluations belong to Phase 12.

## Product boundary

Never Sleep is an information discovery and visualization product, not investment advice. A reported deal must not be presented as completed unless the underlying evidence supports that status. Public information must be handled with attribution, licensing/terms awareness, and privacy safeguards.

## Build roadmap

Follow [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) in order. Each phase is scoped for a separate coding-agent session. Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing shared contracts.
