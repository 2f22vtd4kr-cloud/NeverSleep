# Instructions for every Never Sleep coding agent

You are contributing to one continuous project, not starting a fresh implementation.

## Before changing anything

1. Read this file completely.
2. Read `README.md`, `docs/ARCHITECTURE.md`, and `docs/IMPLEMENTATION_PLAN.md`.
3. Inspect the current codebase and git history. The repository is the source of truth; do not assume an earlier chat's description is current.
4. Identify the requested phase, its prerequisites, acceptance criteria, and files it is allowed to change.
5. Preserve working behavior and the approved visual language in docs/DESIGN_DIRECTION.md. The current scaffold's visual styling is NOT approved and must not be treated as the design reference.

## Non-negotiable design rules

- Read `docs/DESIGN_DIRECTION.md` before touching UI. It is a product requirement.
- Never Sleep uses solid, gently extruded dark-grey continent silhouettes, clean Liquid Glass depth and a globe-first scroll layout. The site atmosphere follows solar elevation at the geographic point currently centred on the globe.
- The globe is the main spatial data surface, not a decorative hero illustration. Keep event markers circular, with clustering, keyboard controls, selection sync, drag/pinch rotation, and zoom.
- Glass must preserve legibility: use real surface contrast, blur, fine borders, restrained highlights, and depth gradients. Avoid excessive bloom, neon outlines, random blobs, ornamental orbit rings, gratuitous rounded cards, and generic crypto/SaaS dashboard tropes.
- The event queue sits directly beneath the sticky globe in two compact horizontal rows. Cards show amount, event type, country/location and a moving context/sector line.
- Desktop and mobile use the same globe-first vertical hierarchy; the page scrolls while the globe remains sticky. The feed is not a full-screen drawer.
- Emerald is reserved for AI product releases and materially large disclosed USD events. New arrivals receive a one-time glass glare that fades across the first four arrivals; the fifth receives none. Never present demo fixtures as live data.
- New-event motion must be brief, reduced-motion aware, and triggered only by actual newly received records. Static demo fixtures must remain clearly labelled and must not masquerade as live.
- Every visible metric, control, marker, animation, and panel must have a real purpose and coherent behavior.
- Before redesigning, audit the current screen and write a short design direction. If available, use UI UX Pro Max for design-system reasoning and unslop for the audit/pass structure. Do not blindly accept generated defaults.
- Use Penpot for a clickable prototype when a significant interaction/layout decision needs validation. Use shadcn/ui and Radix primitives selectively for accessible controls. Other listed libraries are options only when they solve a concrete need; do not install the entire list.
- Validate visual work at desktop and mobile sizes with screenshots/browser inspection where available. A passing build is not proof of good design.

## Non-negotiable engineering rules

- Use the existing Next.js App Router, TypeScript, React, and CSS conventions.
- Keep domain types and shared contracts in `lib/`; do not invent competing event shapes in components.
- Keep components focused and reusable. Avoid giant page components and duplicated business logic.
- Do not add a dependency when the existing stack can do the job. Explain any new dependency in the relevant docs.
- Never put API keys, tokens, or secrets in client code or commit them. Use server-only environment variables and update `.env.example` when needed.
- Never present demo data as live data. Label fixtures and simulated activity clearly.
- Never fabricate a source, citation, deal value, company, location, or verification status.
- Treat all scraped or model-generated content as untrusted input. Validate, normalize, deduplicate, and escape it.
- Respect source terms, rate limits, robots policies where applicable, privacy, and applicable laws.
- Do not store full scraped articles or social posts unless the source licence and product policy permit it.
- The live UI lifetime (60 seconds) is not a data-retention policy. Follow the retention design in `docs/ARCHITECTURE.md`.
- Keep accessibility, keyboard navigation, reduced-motion support, and responsive layouts intact.
- Do not break existing routes or rename shared exports without updating all consumers.

## Working method

1. Implement only the assigned phase. Do not opportunistically build later phases.
2. Run the relevant checks: `npm run lint`, `npm run typecheck`, and `npm run build` when applicable.
3. Add or update tests for changed behavior.
4. Review the final diff for unrelated changes, secrets, dead code, and misleading demo/live labels. For UI work, compare before/after screenshots and check every changed interaction.
5. Update the phase status and implementation notes in `docs/IMPLEMENTATION_PLAN.md`. Update `docs/ARCHITECTURE.md` if a stable contract or boundary changed.
6. Commit with a clear, phase-specific message if the environment allows it.

## Required handoff note

At the end of your work, add a short entry under the relevant phase in `docs/IMPLEMENTATION_PLAN.md` containing:
- Status: complete / partial / blocked.
- What changed (files and behavior).
- Commands run and their results.
- Decisions or contracts introduced.
- Known limitations and exact next step for the successor agent.

Do not mark a phase complete unless its acceptance criteria are met. If blocked, leave the repository in a coherent state and explain the blocker.
