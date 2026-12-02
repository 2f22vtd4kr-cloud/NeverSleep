# Never Sleep — visual and interaction direction

This document is a binding product requirement for every agent that changes the interface. The current starter dashboard styling is an unapproved scaffold. It is not a visual reference and must not be treated as the direction to preserve.

## Product feeling

Never Sleep should feel like a precise, quietly confident instrument for observing global economic activity in motion. Think editorial information design and a carefully composed data terminal—not a generic AI product, crypto trading template, sci-fi control room, or marketing landing page.

The interface should be interesting because the information and relationships are interesting. Do not manufacture excitement with decoration.

## Core composition

- The globe is the primary spatial canvas and the reason the product exists. It must eventually be a real, useful geographic visualization, not a glowing illustration.
- Keep the top-level interface sparse: restrained navigation/status, globe, a compact live event stream, and a detail surface that appears only when requested.
- Treat the feed as a useful index of activity, not a wall of oversized cards.
- Details such as deal participants, amount semantics, source evidence, confidence rationale, company context, capital path, and related events belong behind deliberate disclosure controls.
- Filters, search, time range, source controls, agent health, and settings should be compact and collapsible. The user should decide when to reveal complexity.
- On mobile, use purposeful sheets/drawers and clear focus states; do not simply squeeze the desktop three-column layout.

## Visual language

- **Surfaces:** quiet, mostly flat, with clear separation through spacing and thin rules. A dark or light palette may be selected after testing legibility, but do not default to a generic midnight-neon look.
- **Color:** mostly neutral. Choose one restrained signature accent and a small semantic palette for event types/status. Color must encode meaning, not decoration.
- **Typography:** editorial and highly legible. Use a deliberate type scale; use tabular numerals for money, counts, and timestamps. Avoid over-styled display typography and tiny all-caps labels everywhere.
- **Spacing:** consistent rhythm and intentional alignment. Avoid both cramped data soup and oversized empty hero sections.
- **Shapes:** modest radii only where they clarify grouping or interaction. Avoid wrapping every element in a rounded card.
- **Borders:** thin, low-contrast separators where useful. Avoid decorative frames and nested panel outlines.
- **Icons:** use a consistent icon family (Lucide is available through lucide-react). No emoji icons.
- **Motion:** subtle, fast, and informative. A new event may enter the feed or appear on the globe; no endless pulsing, spinning ornament, parallax, or motion that competes with reading. Respect reduced motion.
- **Copy:** direct, factual, calm. Avoid hype words such as “AI-powered intelligence”, “revolutionary”, “magic”, or fake urgency.

## Explicit anti-patterns

Do not use:
- Purple/blue/pink gradients, glowing blobs, neon outlines, bloom, or ambient radial-gradient backgrounds.
- A large glowing wireframe globe with decorative orbit rings as a substitute for a real map.
- Glassmorphism, floating translucent cards, heavy shadows, or a card for every metric and section.
- Generic AI dashboard tropes: “AI insights” cards, sparkles as a feature, fake agent avatars, invented system-health counters, decorative waveform/ticker strips.
- Arbitrary KPIs, fabricated growth percentages, fake deal values, or simulated events presented as live.
- Giant hero headlines, meaningless slogans, excessive uppercase micro-labels, or random accent colors.
- Excessive border radii, pill controls everywhere, and gradients on buttons.
- Charts that do not answer a concrete user question.

If a design needs a glow, gradient, card, animation, chart, badge, or accent color, the agent must be able to explain what information or interaction it communicates. Otherwise remove it.

## Progressive disclosure and interaction

- The default screen should show only what helps a user understand what is happening globally right now.
- A selected event opens a compact detail drawer/panel. It should not permanently consume the main canvas on smaller screens.
- Secondary information should use accessible disclosure, popover, menu, command palette, or sheet patterns with keyboard support and sensible focus management.
- The user should be able to follow an entity or money path from one event without losing their place in the live view.
- Search and filters must change the actual displayed data.
- Every button and icon control must have a real action, accessible name, focus state, and appropriate disabled/loading state.
- Clearly distinguish live, stale, expired, reported, corroborated, confirmed, and demo content.

## Design workflow and references

Before substantial UI work:
1. Inspect the current screen at desktop and mobile sizes.
2. Audit layout, hierarchy, typography, spacing, color, component repetition, copy, and motion.
3. Write a short proposed direction tied to Never Sleep's product purpose.
4. Build or refine tokens and reusable patterns before styling isolated components.
5. Implement in small passes and review screenshots after each major pass.
6. Check accessibility, reduced motion, keyboard behavior, and responsive behavior.

Use these references selectively:
- [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill): design-system reasoning, component/pattern selection, and pre-delivery review. Do not accept its generated style defaults uncritically; this product explicitly rejects neon/glow dashboard tropes.
- [unslop](https://github.com/heydamir/unslop): audit AI-looking UI, establish a product-specific direction, then improve it in deliberate passes. Use its skill if installed in the coding environment.
- [Penpot](https://github.com/penpot/penpot): create a clickable prototype when the information architecture or responsive interaction needs validation.
- [shadcn/ui](https://github.com/shadcn-ui/ui) and [Radix Primitives](https://github.com/radix-ui/primitives): accessible, customizable building blocks. Use selectively; do not let default component styling dictate the product.
- [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss), [Lucide](https://github.com/lucide-icons/lucide), [Motion](https://github.com/motiondivision/motion), [Floating UI](https://github.com/floating-ui/floating-ui), [cmdk](https://github.com/dip/cmdk), [Sonner](https://github.com/emilkowalski/sonner), [Embla](https://github.com/davidjerleke/embla-carousel), [dnd kit](https://github.com/clauderic/dnd-kit), [Recharts](https://github.com/recharts/recharts), [Storybook](https://github.com/storybookjs/storybook), [axe-core](https://github.com/dequelabs/axe-core), and [Playwright](https://github.com/microsoft/playwright): optional tools when a concrete requirement calls for them. Do not install the list wholesale.

## Visual acceptance checklist

- [ ] The screen looks specific to Never Sleep, not like a generic AI-generated dashboard.
- [ ] The globe is a functional data surface and visually owns the composition without ornamental effects.
- [ ] The default state is calm and minimal; deeper information is discoverable on demand.
- [ ] Typography, spacing, alignment, borders, and color form one coherent system.
- [ ] No decorative metrics, fake charts, invented live signals, or nonfunctional controls.
- [ ] Desktop and mobile each have an intentional information hierarchy.
- [ ] Keyboard, focus, contrast, and reduced-motion behavior are checked.
- [ ] Screenshots or precise visual review notes are included in the phase handoff.