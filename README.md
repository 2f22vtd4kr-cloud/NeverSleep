# Never Sleep

**A live view of global economic activity.**

Never Sleep is a visual intelligence platform for discovering business activity: startup funding, acquisitions, partnerships, major contracts, launches, and other economic events.

The interface is centered on a geographic activity surface, a compact event feed, and event details revealed on demand. The long-term product vision includes bounded AI research workers monitoring permitted public sources, corroborating discoveries, and turning them into structured events.

> **Current status:** the canonical event API and Netlify Postgres event store are implemented, including atomic publication, a 60-second active window, longer-lived deduplication, and scheduled cleanup. The dashboard still displays static illustrative fixtures: no source collectors, AI agents, evidence verification pipeline, or realtime client delivery are connected.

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
- `GET /api/events` and `GET /api/health` — read-only, canonical-schema API and liveness/readiness endpoints. Both are uncached; Netlify deployments use the branch-aware Postgres store.
- Globe geography uses Visionscarto World Atlas (Natural Earth-derived, BSD-3-Clause), with UN-style boundaries including Crimea within Ukraine.
- `docs/DESIGN_DIRECTION.md` — mandatory visual and interaction direction.
- `docs/IMPLEMENTATION_PLAN.md` — sequential implementation roadmap.
- `AGENTS.md` — instructions every coding agent must read.

## Design direction

The interface is an atmospheric frosted-glass instrument: layered translucent surfaces, a restrained solar-time gradient mesh, and a realistic textured Earth as the primary spatial canvas. Day, urban twilight and night palettes follow the longitude centred in the globe. The feed remains compact and event context appears only after selection. Avoid generic neon dashboards, decorative charts, fake metrics and card-heavy layouts.

See [docs/DESIGN_DIRECTION.md](docs/DESIGN_DIRECTION.md) before making UI changes.

## Current interface

- Lazy-loaded orthographic globe with a WebGL textured Earth and night-light overlay, plus an SVG geographic/marker layer using Natural Earth 1:110m borders (`d3-geo`, `visionscarto-world-atlas`, `topojson-client`). Markers retain drag/pinch rotation, zoom, keyboard controls, clustering and reset.
- Compact activity feed with search and expandable event-type filters.
- Event detail panel on desktop and bottom sheet on mobile.
- Expandable evidence/source, capital path, and analysis sections.
- Static demo fixtures are labelled throughout the interface.

The renderer combines a lightweight WebGL sphere texture with the existing orthographic SVG projection. The texture provides day imagery, night city lights and a solar terminator; the SVG layer keeps marker positions and keyboard-operable controls aligned to the same geographic view. If WebGL or remote texture loading fails, the geographic SVG remains visible with its selectable text fallback. Earth imagery is currently loaded from the Three.js examples texture repository at runtime; a later asset pass should vendor and pin the source files for production resilience. All event markers still use labelled illustrative fixtures, not live data.

## Event data contract

`lib/event-schema.ts` defines canonical event schema version 1 using Zod. Validate untrusted input with `parseCanonicalEvent` or `parseCanonicalEventJson`; both return structured field-path issues rather than throwing. Unknown values must be explicit `null`, objects reject unknown keys, and demo fixture provenance is isolated from pipeline events. The contract records event/entity roles, disclosed/estimated/undisclosed amounts, ISO currency codes, nullable geography and coordinate provenance, distinct event/publication/detection timestamps, a maximum 60-second live window, evidence status, confidence rationale, sources, claims, analysis, and a deterministic `dedupeKey`.

`deriveDedupeKey` creates an exact normalized-name grouping key from event type, entity roles/names, and UTC occurrence date (or `undated`). Schema validation verifies that the supplied key matches those fields. This is deterministic grouping, not fuzzy entity resolution: alias matching is deferred to Phases 8 and 14. Currency validation uses the runtime ICU `Intl.supportedValuesOf("currency")` registry; deployments should use a consistent, supported Node/ICU runtime.

`lib/event-adapter.ts` maps validated canonical events into the existing `ActivityEvent` UI contract without changing UI components or inventing data. Events without coordinates and event types not represented by the current UI are returned as skipped. Missing values use explicit unknown labels, and `corroborated` is conservatively displayed as `reported`. The adapter is not yet wired into the page: the app continues to render labelled static demo fixtures.

Evidence-status checks in schema v1 are structural minimums only (source counts/types and distinct publishers). They do not establish source independence, claim-level corroboration, or truth; those evaluations belong to Phase 12.

## Product boundary

Never Sleep is an information discovery and visualization product, not investment advice. A reported deal must not be presented as completed unless the underlying evidence supports that status. Public information must be handled with attribution, licensing/terms awareness, and privacy safeguards.

## Build roadmap

Follow [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) in order. Each phase is scoped for a separate coding-agent session. Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing shared contracts.
