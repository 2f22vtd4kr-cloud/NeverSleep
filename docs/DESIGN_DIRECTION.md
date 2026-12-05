# Never Sleep — visual and interaction direction

This document is the binding visual requirement. The old light paper-style prototype is retired. The new direction is a minimal, atmospheric glass interface built around a realistic, interactive Earth.

## Product feeling

Never Sleep should feel like looking through a softly frosted, colour-shifting glass instrument at the living planet. It is premium, tactile and quietly engaging—not a generic AI dashboard, crypto terminal, or neon sci-fi game.

## Core composition

- The Earth is the primary spatial canvas and must be a realistic textured sphere, not a flat SVG illustration or decorative wireframe.
- Preserve the existing geographic event projection, marker categories, clustering, selected-event emphasis, drag/pinch rotation, zoom, keyboard controls and feed/detail synchronization.
- Desktop: globe is the dominant surface; navigation and live activity are compact; details open only when selected.
- Mobile: the globe is anchored in the upper-right portion of the viewport, with its visible surface occupying roughly 35–50% of the screen height. It remains rotatable and zoomable. Text, controls and activity context sit in the remaining space.
- The activity feed is a compact index, not a wall of cards. Event details remain progressively disclosed.
- The existing data is static demo content. Every view must continue to say so clearly until a real event delivery client is connected.

## Glass and colour system

- Use layered frosted glass: translucent dark surfaces, backdrop blur, fine light borders, subtle inner highlights and controlled depth.
- Use gradient mesh as environmental lighting behind and within glass surfaces, not as decoration on every control.
- The palette follows the solar time at the longitude centred in the globe:
  - **Day:** cool daylight blue, soft cyan and pale atmospheric highlights.
  - **Sunset / sunrise:** urban amber, coral, rose and violet.
  - **Night:** deep indigo, electric blue and restrained violet.
- Derive solar local time from UTC plus centred longitude (longitude / 15). Do not use the device timezone or infer the user's location.
- The globe uses day imagery and night city-light imagery with a physically coherent terminator. The glass veil keeps the planet slightly diffused at all depths; the centre may be clearer than the edge but never completely unfiltered.
- Semantic event colours must remain distinguishable in every solar palette.

## Typography and controls

- Use a highly legible sans-serif for interface text, tabular/monospaced numerals for timestamps and values, and restrained editorial display type only where it helps hierarchy.
- Keep labels direct and factual. Avoid hype, fake urgency and oversized marketing slogans.
- Use the existing Lucide icon family. Controls must have meaningful labels, hover/pressed/disabled/focus states and adequate touch targets.
- Use accessible disclosure, popover, command menu or sheet patterns for secondary information. Do not add libraries unless a concrete interaction requires them.

## Motion

- Rotation and zoom are direct-manipulation interactions with predictable response.
- A genuinely new event may enter the feed and appear on the globe with a short, restrained arrival animation. Do not pulse continuously or animate existing fixtures as if they were live.
- Theme transitions should be gradual and follow the globe's facing solar phase.
- Respect prefers-reduced-motion; all functionality must remain available without animation.

## Explicit anti-patterns

- Paper backgrounds, cream surfaces, editorial newsprint as the primary visual language.
- Flat placeholder globe when the textured Earth renderer is available.
- Overdone neon glow, bloom, gradients that obscure content, generic cyberpunk clutter, and decorative orbit rings.
- Excessive nested cards, oversized dashboard KPIs, fake charts/counters, invented live activity or decorative agent-status panels.
- Controls without real actions, markers without accessible names, and animation that competes with reading.

## Design workflow

1. Audit the current desktop and mobile interface against this document.
2. Define tokens and reusable glass surfaces before styling isolated components.
3. Preserve the existing domain and accessibility contracts while replacing the visual system.
4. Validate the textured globe against the SVG marker projection at multiple rotations and sizes.
5. Verify day/sunset/night transitions at known UTC/longitude combinations.
6. Inspect desktop and mobile screenshots, keyboard navigation, touch interactions, contrast and reduced motion.

## Tool guidance

Use the tools from the project brief selectively:
- **UI UX Pro Max** for product-specific design-system reasoning and a pre-delivery audit.
- **UnSlop** for a deliberate visual audit and removal of generic generated patterns.
- **Penpot** for a clickable prototype if layout or interaction decisions need validation.
- **shadcn/ui / Radix** for accessible primitives when needed; preserve NeverSleep's visual system rather than their defaults.
- **Tailwind, Lucide, Motion, Magic UI, Floating UI, cmdk, Sonner, Embla, dnd kit, Recharts, Storybook, axe-core and Playwright** only when they solve a concrete requirement. Do not install the list wholesale.

## Acceptance checklist

- [ ] The paper theme is replaced by a coherent frosted-glass and gradient-mesh system.
- [ ] A realistic Earth texture renders as a sphere and stays aligned with the existing geographic markers.
- [ ] Globe rotation, zoom, clustering, keyboard interaction and event selection still work.
- [ ] Day, sunset and night themes follow the centred longitude's solar time.
- [ ] Mobile places the globe in the upper-right area without hiding essential content or controls.
- [ ] New-event motion is meaningful, brief and reduced-motion aware.
- [ ] Demo data remains clearly labelled as demo.
- [ ] WCAG AA contrast, keyboard access, focus management and responsive behavior are preserved.
- [ ] Desktop and mobile browser screenshots have been inspected.
