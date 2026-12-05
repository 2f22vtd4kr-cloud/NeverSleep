import type { EventCategory } from "@/lib/demo-data";

interface GlobeMarkerProps {
  category: EventCategory;
  selected: boolean;
}

/** Round category marker positioned in globe viewBox units; its accessible label provides event context. */
export function GlobeMarker({ category, selected }: GlobeMarkerProps) {
  const scale = selected ? 1.35 : 1;
  return <g className={`marker-shape marker-${category}${selected ? " is-selected" : ""}`}>
    {selected && <circle r="11" className="marker-selection-ring" />}
    <circle r="6.2" transform={`scale(${scale})`} />
  </g>;
}
