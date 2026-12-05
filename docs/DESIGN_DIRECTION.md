# Never Sleep — visual and interaction direction

This document is the binding visual requirement. The current interface is a lightweight dot-matrix globe with calm, pale glass surfaces; do not reintroduce the heavier textured Earth or solar-cycle theme.

## Direction

- **Product:** A geographic instrument for scanning illustrative global business activity.
- **Character:** Quiet, precise, tactile.
- **World:** A cool glass observatory above a pointillist Earth.
- **Moments:** The finely depth-shaded dot globe and its investor-to-company route animation.
- **Signature:** A single round event dot, selected by a restrained blue focus halo.

## Composition

- The globe is the primary spatial surface; retain its existing map projection, depth shading, rotation, zoom, clustering, keyboard access and event synchronization.
- Keep the globe pale, lightweight and legible. Do not load day/night textures or change the interface palette by longitude or time of day.
- Desktop keeps the globe dominant with a compact event feed and on-demand details.
- Mobile places the globe in the upper-right area, with essential activity and controls reachable.
- Selecting a mobile marker opens a compact quick-look dialog over the globe. Its dimmed, softly blurred backdrop must leave the map visibly recognizable. Show only basic event context and a clear link to the full event record.
- The full event record is a separate route. Keep fixture labels and source/evidence caveats visible there.

## Surface, color, and type

- Use a restrained cool-neutral palette: pale atmospheric background, graphite text, translucent white glass and one muted blue accent.
- Use glass as a material, not decoration: translucent surfaces, backdrop blur, fine borders, quiet highlights and soft neutral depth shadows. Keep the text surface opaque enough to maintain contrast.
- The globe may use neutral depth gradients: far-side dots recede, while front-facing dots remain crisp and unobstructed.
- Keep the globe as the one rich visual. Avoid gratuitous gradient meshes, neon, glows, decorative orbits, blobs, and excessive nested cards.
- Use the existing sans-serif interface typography and Lucide controls. Keep text readable, labels direct and numerical details tabular.
- Event categories use a consistent round marker shape. Category names, not geometric shapes, communicate event type. Functional interface icons remain meaningful line icons.

## Interaction and motion

- Direct manipulation controls remain predictable. Small controls may use brief, tactile press and surface transitions; avoid bouncy or looping motion.
- Capital routes animate only when the route feature is intentionally playing. Respect reduced motion.
- Selecting a marker opens quick-look on mobile and the existing contextual details on wider screens. Escape and close controls dismiss the dialog and restore focus.
- The quick-look action navigates to `/events/[id]`, which presents the complete illustrative record and a path back to the globe.
- Static fixture content must never be represented as live or verified.

## Accessibility and validation

- Preserve keyboard navigation, visible focus, dialog focus containment, inert background behavior, focus restoration, semantic controls, and reduced-motion support.
- Ensure glass surfaces retain WCAG AA text contrast and touch controls remain usable.
- Verify marker shape consistency across globe, feed, filters and legend.
- Inspect desktop and mobile browser screenshots and exercise marker selection, quick-look dismissal, full-record navigation, and back navigation.

## Anti-patterns

- Solar-time palette switching, external day/night Earth textures, or loading-heavy decorative globe effects.
- Triangles, squares or diamonds for event markers.
- Opaque mobile scrims or large bottom sheets that hide the globe during quick-look.
- Generic AI-dashboard tropes, fake live metrics, decorative-only controls, continuously pulsing dots, overdone glass blur or gradients that obscure data.
