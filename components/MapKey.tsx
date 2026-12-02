import { CATEGORY_META, EVENT_CATEGORIES } from "@/lib/event-format";

export function MapKey() {
  return <div className="map-key" role="region" aria-label="Map marker key">
    {EVENT_CATEGORIES.map((category) => <div key={category}><i className={`key-dot ${category}`} /> {CATEGORY_META[category].label}</div>)}
    <div><i className="key-cluster">2</i> Nearby events, grouped; select to zoom in</div>
    <p>Markers show approximate locations of illustrative demo events. Land and borders: Natural Earth 1:110m.</p>
  </div>;
}
