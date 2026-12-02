# Never Sleep

**A live view of global economic activity.**

Never Sleep is a visual intelligence platform for discovering business activity: startup funding, acquisitions, partnerships, major contracts, launches, and other economic events.

The interface is centered on a geographic activity surface, a compact event feed, and event details revealed on demand. The long-term product vision includes bounded AI research workers monitoring permitted public sources, corroborating discoveries, and turning them into structured events.

> **Current status:** frontend prototype only. All displayed events are static illustrative fixtures. No live sources, AI agents, transaction verification, or realtime event delivery are connected.

## Product principles

1. **Evidence over hype.** Distinguish confirmed facts, credible reports, and unverified signals.
2. **Progressive disclosure.** Keep the default view calm; reveal filters and deeper context on demand.
3. **One event model.** The globe and feed use the same normalized event fixtures.
4. **Ephemeral presentation, controlled retention.** The intended live presentation window is 60 seconds; deduplication and provenance are separate concerns.
5. **Composable implementation.** Small phases preserve shared contracts and architecture.

## Run locally

Requirements: Node.js 20.9+ and npm.

~~~bash
npm install
npm run dev
~~~

Open http://localhost:3000.

~~~bash
npm run lint
npm run typecheck
npm run build
~~~

## Repository guide

- `app/` — Next.js App Router application and global styles.
- `components/` — reusable interface components (introduced in Phase 2).
- `lib/` — shared event types and demo fixtures.
- `docs/ARCHITECTURE.md` — stable system boundaries and contracts.
- `docs/DESIGN_DIRECTION.md` — mandatory visual and interaction direction.
- `docs/IMPLEMENTATION_PLAN.md` — sequential implementation roadmap.
- `AGENTS.md` — instructions every coding agent must read.

## Design direction

The interface is a restrained, light editorial instrument: neutral paper surfaces, clear typography, fine separators, purposeful data density, and a muted green accent. The globe is a functional geographic surface, the feed is compact, and event context appears only after selection. Avoid generic AI dashboards, neon effects, gradients, ornamental charts, and card-heavy layouts.

See [docs/DESIGN_DIRECTION.md](docs/DESIGN_DIRECTION.md) before making UI changes.

## Current interface

- Orthographic globe with a graticule, coarse placeholder land outlines, geographic demo markers, drag rotation, west/east controls, and reset.
- Compact activity feed with search and expandable event-type filters.
- Event detail panel on desktop and bottom sheet on mobile.
- Expandable evidence/source, capital path, and analysis sections.
- Static demo fixtures are labelled throughout the interface.

The land outlines are intentionally coarse placeholders. Phase 4 replaces the current renderer with a dedicated globe implementation.

## Product boundary

Never Sleep is an information discovery and visualization product, not investment advice. A reported deal must not be presented as completed unless the underlying evidence supports that status. Public information must be handled with attribution, licensing/terms awareness, and privacy safeguards.

## Build roadmap

Follow [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) in order. Each phase is scoped for a separate coding-agent session. Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing shared contracts.
