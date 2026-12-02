import { CATEGORY_META, EVENT_CATEGORIES } from "@/lib/event-format";

export function MapKey() {
  return <div className="map-key" role="region" aria-label="Map marker key">
    {EVENT_CATEGORIES.map((category) => <div key={category}><i className={`key-dot ${category}`} /> {CATEGORY_META[category].label}</div>)}
    <p>Markers show approximate locations of illustrative demo events.</p>
  </div>;
}
