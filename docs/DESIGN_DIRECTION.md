# Never Sleep — visual and interaction direction

This is the current binding visual requirement. The homepage is a globe-first financial intelligence instrument: a spatial view of accepted business events, with a compact, continuously readable event queue beneath it.

## Product hierarchy

- The globe is the primary surface and remains visible while the homepage scrolls.
- The event queue sits directly below the globe in two compact rows. The queue itself scrolls horizontally when needed; the page scrolls vertically.
- Event windows show only the scan-critical facts: company, amount, event type, country/location, and a continuously moving sector/context line. Do not truncate the context line with an ellipsis.
- Selecting an event synchronizes its globe marker and opens the existing evidence-rich detail view.
- The Intelligence Observatory remains a secondary layer below the event queue.

## Globe material and geography

- Replace the old dotted continent texture with plain, connected, dark-grey continent surfaces. Keep the silhouettes deliberately simple, without internal country borders or fine geographic detail.
- Land should have a subtle raised edge and top-face shading so it reads as a shallow solid surface, not a flat decal or paper cut-out.
- Keep the ocean plane quiet and uncluttered. Do not add ocean dots or a decorative graticule.
- Preserve orthographic projection, drag/pinch rotation, zoom, keyboard controls, marker clustering, selection sync and route semantics.
- New event markers receive a short, clearly visible arrival pulse. The pulse is tied to genuinely new accepted event IDs, never to a page refresh or fixture re-render.

## Event arrival and semantic colour

- A new accepted event gets a one-time Liquid Glass glare across its compact window. The first four newest arrivals receive descending glare intensity; the fifth and older arrivals receive no arrival glare.
- The glare is a refractive highlight moving through the glass, not a permanent border, generic blur or glow blob.
- Ordinary financial events retain the cool blue family.
- Emerald is a scarce editorial signal reserved for AI product/model releases and materially large, disclosed financial events. It must not colour every launch or every new event.
- Never infer founder age, transaction value, company location or sector where the accepted source record does not support it. Estimated amounts do not qualify for the disclosed-value emerald threshold.
- AI product launches are a separate event lane from funding/acquisition activity. Their sources must be registered, attribution-preserving and approved under the source policy before they are enabled.

## Solar-time atmosphere and glass depth

- The whole site shifts between dawn, day, dusk and night according to the sun's elevation at the latitude/longitude currently centred on the globe. It is not based on the device timezone.
- The transition should be slow and atmospheric, changing the outer plane, glass tint, text contrast, globe disc and subtle highlights together.
- Liquid Glass depth comes from layered translucent planes, soft focus, refraction and clean specular light. No grain, noise, fabric, etched or frosted texture overlays.
- The emerald event glare is separate from the ambient time-of-day atmosphere and only appears on qualifying event arrivals.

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

- Permanently green widgets or a permanently neon globe.
- Green colour applied to ordinary financial events or every product announcement.
- Dotted/pointillist continents, busy borders, topographic texture or external day/night Earth imagery.
- Grainy Liquid Glass texture, generic dashboard card grids, excessive nested cards, decorative orbits or fake live indicators.
- Replacing missing source evidence with model guesses or demo records.
