# Never Sleep

**The world of money, live.**

Never Sleep is a real-time visual intelligence platform for discovering economic activity as it happens: startup funding, acquisitions, partnerships, major contracts, launches, and other business deals.

The experience is centered on a lightweight 3D-style globe, a live event stream, and expandable intelligence panels. The long-term product vision includes multiple AI research agents monitoring public sources, corroborating discoveries, and turning them into structured, geographically contextualized events.

> **Current status:** foundational frontend prototype. The events currently shown are clearly labelled illustrative demo data. No live sources, AI agents, or transaction verification are connected yet.

## Product principles

1. **Live first.** The globe and event stream are the primary interface.
2. **Evidence over hype.** Distinguish confirmed facts, credible reports, and unverified signals.
3. **Progressive disclosure.** Keep the default view minimal; reveal deeper context on demand.
4. **One event model.** Every source and agent produces the same normalized event shape.
5. **Ephemeral presentation, controlled retention.** Events leave the live surface after 60 seconds. Short-lived deduplication and source provenance are separate concerns.
6. **Composable implementation.** Small implementation phases must preserve shared contracts and architecture.

## Run locally

Requirements: Node.js 20.9+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm run lint
npm run typecheck
npm run build
```

## Repository guide

- `app/` — Next.js App Router application and global styles.
- `components/` — reusable interface components.
- `lib/` — shared types, demo data, and domain utilities.
- `docs/ARCHITECTURE.md` — stable system boundaries and contracts.
- `docs/DESIGN_DIRECTION.md` — mandatory visual and interaction direction.
- `docs/IMPLEMENTATION_PLAN.md` — sequential, agent-sized implementation roadmap.
- `AGENTS.md` — instructions every future coding agent must read.

## Design direction

The initial visual styling is a disposable scaffold, not an approved design reference. All future UI work must follow [docs/DESIGN_DIRECTION.md](docs/DESIGN_DIRECTION.md). Never Sleep should feel like a carefully designed live global-market instrument: restrained, editorial, information-dense, and progressively disclosed—not a generic AI dashboard.

## Current interface

The prototype includes:
- Global activity globe with illustrative event markers and animated connection arcs.
- Live event feed with category filters and search.
- Selectable event details with source/evidence placeholders.
- Activity metrics, market pulse, and agent-status presentation.
- Responsive desktop and mobile layouts.

## Important product boundary

Never Sleep is an information discovery and visualization product, not a source of investment advice. It must not imply that a reported deal is completed unless the underlying evidence supports that status. Publicly visible information should be handled with source attribution, licensing/terms awareness, and privacy safeguards.

## Build roadmap

Follow [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) in order. Each phase is intentionally scoped for a separate coding-agent session. Before changing shared contracts, read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and update it when the architecture changes.
