import { CATEGORY_META, EVENT_CATEGORIES } from "@/lib/event-format";

export function MapKey({ visible }: { visible: boolean }) {
  return <div id="map-key" className="map-key" role="region" aria-label="Map marker key" hidden={!visible}>
    {EVENT_CATEGORIES.map((category) => <div key={category}><i className={`key-dot ${category}`} aria-hidden="true" /> {CATEGORY_META[category].label}</div>)}
    <div><i className="key-cluster" aria-hidden="true">2</i> Nearby events, grouped; select to zoom in</div>
    <p>Markers show approximate locations of illustrative demo events. Land and borders: Natural Earth 1:110m.</p>
  </div>;
}
