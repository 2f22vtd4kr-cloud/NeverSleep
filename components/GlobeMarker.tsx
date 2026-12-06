import type { EventCategory } from "@/lib/demo-data";

interface GlobeMarkerProps {
  category: EventCategory;
  selected: boolean;
  emerald?: boolean;
}

export function GlobeMarker({ category, selected, emerald = false }: GlobeMarkerProps) {
  const scale = selected ? 1.35 : 1;
  return <g className={`marker-shape marker-${category}${selected ? " is-selected" : ""}${emerald ? " marker-emerald" : ""}`}>
    {emerald && <circle r="13" className="marker-emerald-halo" />}
    {selected && <circle r="11" className="marker-selection-ring" />}
    <circle r="6.2" transform={`scale(${scale})`} />
  </g>;
}
