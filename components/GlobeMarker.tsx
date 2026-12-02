import type { EventCategory } from "@/lib/demo-data";

interface GlobeMarkerProps {
  category: EventCategory;
  selected: boolean;
}

/**
 * Category-shaped marker drawn at the origin (the caller positions it), in globe viewBox units.
 * Shape and colour both encode category so meaning survives without colour: circle = funding,
 * square = acquisition, diamond = commercial deal, triangle = launch. Colours are CSS tokens shared with the feed.
 */
export function GlobeMarker({ category, selected }: GlobeMarkerProps) {
  const scale = selected ? 1.35 : 1;
  return <g className={`marker-shape marker-${category}${selected ? " is-selected" : ""}`}>
    {selected && <circle r="11" className="marker-selection-ring" />}
    <g transform={`scale(${scale})`}>
      {category === "funding" && <circle r="4.6" />}
      {category === "acquisition" && <rect x="-4.1" y="-4.1" width="8.2" height="8.2" />}
      {category === "deal" && <path d="M0 -5.4 5.2 0 0 5.4 -5.2 0Z" />}
      {category === "launch" && <path d="M0 -5.2 4.8 3.8 -4.8 3.8Z" />}
    </g>
  </g>;
}
