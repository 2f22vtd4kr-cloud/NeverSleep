# Never Sleep — visual and interaction direction

The interface is a light, precise spatial instrument. The globe is the visual anchor: a monochrome dotted Earth, crisp and quiet, with restrained animated connections that explain cross-border activity.

## Product feeling
Calm, tactile, minimal and data-led. Use Bencho as a reference for its soft neutral canvas, pill controls, compact type and purposeful micro-interactions. Do not reproduce its components verbatim; translate the visual language into Never Sleep.

## Globe
- Render a dotted orthographic Earth from the existing Natural Earth geography. Dark dots form land; pale dots form the ocean and sphere.
- Keep the globe large and partially cropped in the upper-right quadrant on mobile. It remains fully rotatable, zoomable and keyboard accessible.
- Keep existing event coordinates, category markers, clustering, selection, and feed/detail synchronization.
- Show connections as restrained curved paths between geographic endpoints. Animated route dashes should be brief/low-key and reduced-motion aware.
- Example route visuals must be explicitly labelled illustrative unless backed by a real event record. Never imply an invented investor, transaction, or live source.
- No remote Earth texture downloads, WebGL texture shader, city lights, atmospheric bloom, or day/night colour cycle.

## Surface and type
- Near-monochrome palette: paper #f7f7f6, white #fff, ink #17181a, warm grey #5c5b56 and muted grey #85847f.
- Use Inter for interface typography and DM Mono for small metadata and numeric values.
- Use pill geometry for controls; 20–28px radii for major surfaces. Separate surfaces with subtle 6–10% ink lines and quiet tonal changes rather than heavy shadows.
- Colour is reserved for semantic event categories and small data accents, never ambient background lighting.
- Keep controls tactile, labelled, keyboard operable and at least 40px on touch layouts.

## Layout
- Desktop: compact activity index at left, dominant globe in the main area, details only after selection.
- Mobile: oversized globe anchored top-right and intentionally cropped by the viewport; heading, activity context and controls remain reachable below/around it.
- Preserve the existing feed drawer and detail sheet behavior. Avoid card stacks and dashboard KPI blocks.

## Motion and performance
- Drag/pinch and keyboard rotation/zoom remain direct and predictable.
- Routes may use a subtle dash-flow animation. Respect prefers-reduced-motion and keep the path visible when motion is disabled.
- Do not continuously animate static event markers as if new records were arriving.
- Prefer SVG geometry and CSS over heavy textures, remote assets, and continuously running shaders.

## Data and trust
- The current event set is static illustrative demo data. Keep the static/demo labels visible.
- Route examples are illustrative, not a real investment record. Real connections must come from validated event entities and coordinates.
- Preserve the shared ActivityEvent contract and all existing filtering, clustering, selection, and detail behavior.

## Acceptance
- [ ] Light monochrome visual system replaces the dark solar-glass styling.
- [ ] Dotted Earth uses Natural Earth land geometry and stays aligned with event markers.
- [ ] Existing drag, pinch, keyboard controls, zoom, clustering and selection remain intact.
- [ ] Cross-border route is clear, subtle and labelled illustrative until backed by data.
- [ ] No solar-time theme updates, texture image requests, or WebGL texture rendering.
- [ ] Mobile globe is oversized, upper-right and partially cropped without blocking content.
- [ ] Feed, details, demo labels and accessibility behavior remain intact.
- [ ] Lint, typecheck, tests and production build are run; desktop/mobile screenshots are visually reviewed.
