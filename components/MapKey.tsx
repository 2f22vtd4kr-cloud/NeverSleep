import { GlassCard } from "@/components/liquid-glass/glass-card";
import { CATEGORY_META, EVENT_CATEGORIES } from "@/lib/event-format";

export function MapKey({ visible, demo = true }: { visible: boolean; demo?: boolean }) {
  return <GlassCard id="map-key" className="map-key" role="region" aria-label="Map marker key" hidden={!visible} blur={6} tint={0.5}>
    {EVENT_CATEGORIES.map((category) => <div key={category}><span className="key-glyph"><i className={`event-symbol symbol-${category}`} aria-hidden="true" /></span>{CATEGORY_META[category].label}</div>)}
    <div><span className="key-glyph"><i className="key-cluster" aria-hidden="true">2</i></span>Nearby events, grouped; select to zoom in</div>
    <div><span className="key-glyph"><i className="key-route" aria-hidden="true" /></span>Capital route, from source to recipient</div>
    <p>Markers and routes show approximate locations of {demo ? "illustrative demo events" : "accepted pipeline events"}. Land dots: Natural Earth 1:110m on a 1° grid.</p>
  </GlassCard>;
}
