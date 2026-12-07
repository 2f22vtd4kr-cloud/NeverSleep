# Never Sleep — visual and interaction direction

This is the current binding visual requirement. The homepage is a globe-first financial intelligence instrument: a spatial view of accepted business events, with a compact, continuously readable event queue beneath it.

## Product hierarchy

- The globe is the primary surface and remains visible while the homepage scrolls.
- The event queue sits directly below the globe in two compact rows. The queue itself scrolls horizontally when needed; the page scrolls vertically.
- Event windows show only the scan-critical facts: company, amount, event type, country/location, and a continuously moving sector/context line. Do not truncate the context line with an ellipsis.
- Selecting an event synchronizes its globe marker and opens the existing evidence-rich detail view.
- The Intelligence Observatory remains a secondary layer below the event queue.

## Globe material and geography

- Replace the old dotted continent texture with plain, connected, light-grey continent surfaces. Keep the silhouettes deliberately simple, without internal country borders or fine geographic detail.
- Land should have a subtle raised edge and top-face shading so it reads as a shallow solid surface, not a flat decal or paper cut-out.
- Keep the ocean plane quiet and uncluttered. Do not add ocean dots or a decorative graticule.
- Preserve orthographic projection, drag/pinch rotation, zoom, keyboard controls, marker clustering, selection sync and route semantics.
- New event markers receive a short, clearly visible arrival pulse. The pulse is tied to genuinely new accepted event IDs, never to a page refresh or fixture re-render.

## Event arrival and semantic colour

- A new accepted event gets a one-time Liquid Glass response across its compact window. The first four newest arrivals receive descending intensity; the fifth and older arrivals receive no arrival response.
- The response is a localized, directional green refractive wave paired with the Liquid Glass engine's single pulse. It is event-driven, not hover-driven, and fades fully back to neutral resting glass.
- No idle state may show green event dots, green marker fills, green card borders, green card fills, green labels or green glows. Category dots remain in their blue/slate semantic family.
- Ordinary financial events retain the cool blue family.
- Emerald is a scarce trigger reserved for AI product/model releases and materially large, disclosed financial events. It must not colour every launch or every new event. A qualifying event remains visually neutral until it genuinely arrives.
- Never infer founder age, transaction value, company location or sector where the accepted source record does not support it. Estimated amounts do not qualify for the disclosed-value emerald threshold.
- AI product launches are a separate event lane from funding/acquisition activity. Their sources must be registered, attribution-preserving and approved under the source policy before they are enabled.

## Solar-time atmosphere and efficient globe surfaces

- The whole site shifts between dawn, day, dusk and night according to the sun's elevation at the latitude/longitude currently centred on the globe. It is not based on the device timezone.
- The transition should be slow and atmospheric, changing the outer plane, panel tint, text contrast and globe disc together. The visual progression is cool airy blue daylight → warm ivory/amber dawn → lavender/rose dusk → deep indigo night, with long, smooth crossfades. Twilight must linger before the palette enters night; globe illumination must not snap on phase changes or chase pointer movement.
- Each phase must have readable foreground/muted text and high-opacity glass surfaces. Night is not a low-contrast dark overlay: it uses a distinct indigo palette, bright neutral type and opaque-enough translucent panels.
- The globe is a deliberately low-cost, flat spatial surface: one quiet solid ocean disc and continuous light-grey continent silhouettes with only a shallow, restrained sidewall. Land and markers stay crisp. Do not use backdrop filters, sampled refraction, blur layers, dot lattices or per-cell drawing.
- Liquid Glass is reserved for compact controls and windows, not the globe itself. Keep every button, including controls mounted inside popup portals, on the same key-button glass material and preserve the short colour splash on press. No grain, noise, fabric, etched or frosted texture overlays.
- The emerald event wave is separate from ambient solar light and only appears on qualifying new accepted arrivals.

## Data integrity

- The homepage must read the canonical /api/events response. It must not present fixture data as live.
- If the live store is not configured or unavailable, illustrative fixtures may be shown only with an explicit "Illustrative demo" label.
- An available live store with zero accepted events must show an honest empty state, not fixture substitution.
- Event cards, map markers and detail panels must all represent the same canonical accepted records.

## Responsive behaviour and accessibility

- Desktop and mobile both use the globe-first vertical hierarchy. The globe stays sticky near the top while the event queue and Observatory scroll.
- The feed is not a full-screen drawer. Keep the globe visible while users browse events.
- On compact screens the globe is shorter but remains the first visual surface; the event queue stays in two rows and scrolls horizontally within its own region.
- Keep marker shapes circular and distinguish event types with labels as well as colour.
- Preserve keyboard access, visible focus, reduced-motion handling, touch targets, safe-area insets, and the existing quick-look/full-record navigation.

## Explicitly avoid

- Any permanent green marker, status dot, event-window border, event-window fill, label or ambient glow.
- A green response on hover or initial render; green is reserved for the short one-shot wave on qualifying new accepted events.
- Green colour applied to ordinary financial events or every product announcement.
- Dotted/pointillist continents, busy borders, topographic texture or external day/night Earth imagery.
- Grainy Liquid Glass texture, generic dashboard card grids, excessive nested cards, decorative orbits or fake live indicators.
- Replacing missing source evidence with model guesses or demo records.

## Corrective visual acceptance — December 6, 2026

The first globe-first release did not meet the visual acceptance bar. The corrective pass treats the user's three mobile screenshots and supplied motion videos as regression references.

- Continents are light grey, with a darker but restrained extruded sidewall. All resting event markers use their blue/slate category colour; no marker has a permanent green fill or outer glow. Selection and one-time new-arrival pulses remain separate states.
- The globe is a pinned, higher stacking layer. Activity and Observatory content may scroll behind it but must never paint over the globe. Verify the globe remains the top hit target after a long scroll on desktop and mobile.
- Globe depth comes from a softly shaded CSS ocean sphere plus a narrow, radial backdrop-blur band at the limb; the land dots and interactive SVG markers remain sharp.
- Solar-time palettes crossfade over tens of seconds across the page surfaces and ocean sphere. Reduced-motion mode removes those transitions.
- Observatory is not a text-only KPI grid. Its primary 24-hour activity chart is a real interactive stacked histogram, grouped by canonical event type and hourly verification time. Pointer hover, tap and keyboard focus reveal the selected hour. Empty/unavailable stores render an honest empty state; no demo series is substituted.
- Interaction reference: https://bencho.dev/ and https://github.com/cabralorenzo/bencho (MIT). The Observatory chart uses the same class of scrub-and-tooltip interaction, but its series is computed from accepted pipeline records rather than Bencho's illustrative sample data. No Bencho source code or assets are copied into this project.
- Motion reference: the user-supplied December 6 videos show gradual ambient colour/light shifts, tactile state transitions and an animated stacked-bar data display. Use those as the motion quality bar; do not substitute static mockups or decorative-only charts.


## User reference reconstruction — December 7, 2026

The two supplied phone recordings are the binding motion references for this pass. Recording A establishes cohesive atmospheric movement from cool daylight through warm ivory/amber and lavender/rose into deep indigo night. Recording B establishes a localized green refractive response that appears only after a success action and returns to neutral. The floral wallpaper and payment product layout are not part of NeverSleep's visual composition.

Acceptance:
- [ ] Every resting event card and globe marker is free of green tint, green status dot, green border and green glow.
- [ ] The first four newly accepted qualifying events each receive one brief Liquid Glass pulse and directional green wave, strongest first and fading by rank; no fifth event wave.
- [ ] No pulse runs on page mount, stale fixtures, refresh baseline, hover or pointer movement. Reduced-motion mode keeps a neutral static state.
- [ ] All four solar phases are captured on desktop and mobile in the browser QA artifact and are visually distinct.
- [ ] The globe uses continuous land surfaces with no pointillist dots, and its palette crossfades smoothly over a long easing window.
- [ ] Primary and supporting text meet WCAG 2.1 AA in all four phases.
- [ ] Existing API, event attribution, selection, rotation, route, detail and Observatory behavior remains unchanged.
