import type { EventCategory } from "@/lib/demo-data";

interface GlobeMarkerProps {
  category: EventCategory;
  x: number;
  y: number;
  selected: boolean;
}

/** Category-shaped marker: circle = funding, square = acquisition, diamond = commercial deal, triangle = launch. */
export function GlobeMarker({ category, x, y, selected }: GlobeMarkerProps) {
  const common = { fill: selected ? "#315f50" : "#477765", stroke: "#fffdf8", strokeWidth: selected ? 1.1 : 0.7 };
  return <g transform={`translate(${x} ${y})`}>
    {selected && <circle r="3.9" fill="none" stroke="#477765" strokeWidth=".65" />}
    {category === "funding" && <circle r={selected ? 2.2 : 1.65} {...common} />}
    {category === "acquisition" && <rect x="-1.8" y="-1.8" width="3.6" height="3.6" {...common} />}
    {category === "deal" && <path d="M0 -2.3 2.2 0 0 2.3 -2.2 0Z" {...common} />}
    {category === "launch" && <path d="M0 -2.3 2.1 1.7 -2.1 1.7Z" {...common} />}
  </g>;
}
