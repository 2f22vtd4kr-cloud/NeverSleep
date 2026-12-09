export type EventCategory = "funding" | "acquisition" | "deal" | "launch";

export type EvidenceStatus = "confirmed" | "reported" | "unverified";

/** Where the capital in an event comes from. Drawn as the start of the event's route on the globe. */
export interface CapitalOrigin {
  location: string;
  latitude: number;
  longitude: number;
}

export interface ActivityEvent {
  id: string;
  /** True for local visual fixtures; false for records adapted from the accepted event store. */
  isDemo?: boolean;
  category: EventCategory;
  title: string;
  company: string;
  location: string;
  market: string;
  value: string;
  timeAgo: string;
  summary: string;
  insight: string;
  investor: string;
  confidence: number;
  evidenceStatus: EvidenceStatus;
  latitude: number;
  longitude: number;
  sourceNames: string[];
  /** Canonical source links; absent for illustrative fixtures that have no real URL. */
  sourceLinks?: { publisher: string; url: string }[];
  firstSeenAt: string;
  expiresAt: string;
  /** Omitted when the source of capital or its location is unknown; the event then has no route. */
  capitalOrigin?: CapitalOrigin;
}

/**
 * Fixtures for the visual prototype only. Do not treat these as real events.
 * Production events must be validated and attributed to actual public sources.
 */
const now = Date.now();

export const DEMO_EVENTS: ActivityEvent[] = [
  {
    id: "demo-001", category: "funding", title: "Series B funding round announced",
    company: "Northstar AI", location: "San Francisco, US", market: "United States",
    value: "$120M", timeAgo: "12s ago",
    summary: "An illustrative AI infrastructure funding announcement. The live product will attach the original announcement and corroborating coverage here.",
    insight: "Demo analysis: a round of this size may indicate growing demand for enterprise AI infrastructure. Production insights must separate sourced facts from model interpretation.",
    investor: "Horizon Ventures", confidence: 94, evidenceStatus: "reported",
    latitude: 37.7749, longitude: -122.4194, sourceNames: ["Demo source"],
    firstSeenAt: new Date(now - 12_000).toISOString(), expiresAt: new Date(now + 48_000).toISOString(),
    capitalOrigin: { location: "Toronto, Canada", latitude: 43.6532, longitude: -79.3832 },
  },
  {
    id: "demo-002", category: "acquisition", title: "Strategic acquisition completed",
    company: "Meridian Labs", location: "London, UK", market: "United Kingdom",
    value: "$480M", timeAgo: "28s ago",
    summary: "An illustrative acquisition event used to demonstrate the deal-detail interface.",
    insight: "Demo analysis: an acquisition can expand geographic reach, talent, or product capabilities. A production record needs buyer, seller, deal status, and primary evidence.",
    investor: "Atlas Group", confidence: 88, evidenceStatus: "reported",
    latitude: 51.5072, longitude: -0.1276, sourceNames: ["Demo source"],
    firstSeenAt: new Date(now - 28_000).toISOString(), expiresAt: new Date(now + 32_000).toISOString(),
    capitalOrigin: { location: "New York, US", latitude: 40.7128, longitude: -74.006 },
  },
  {
    id: "demo-003", category: "deal", title: "Multi-year infrastructure contract",
    company: "VoltGrid", location: "Singapore", market: "Asia Pacific",
    value: "$65M", timeAgo: "41s ago",
    summary: "An illustrative commercial contract event. The production experience will link counterparties and source documents.",
    insight: "Demo analysis: contract duration and counterparty quality matter as much as headline value. Unknown values should remain explicitly unknown.",
    investor: "Pacific Energy", confidence: 81, evidenceStatus: "unverified",
    latitude: 1.3521, longitude: 103.8198, sourceNames: ["Demo source"],
    firstSeenAt: new Date(now - 41_000).toISOString(), expiresAt: new Date(now + 19_000).toISOString(),
    capitalOrigin: { location: "Sydney, Australia", latitude: -33.8688, longitude: 151.2093 },
  },
  {
    id: "demo-004", category: "funding", title: "Seed round backs climate platform",
    company: "TerraForm", location: "Berlin, Germany", market: "Europe",
    value: "$18M", timeAgo: "53s ago",
    summary: "An illustrative seed investment event for the prototype.",
    insight: "Demo analysis: early-stage funding can signal investor appetite in a sector, but a single round is not a market-wide trend.",
    investor: "Greenline Capital", confidence: 91, evidenceStatus: "reported",
    latitude: 52.52, longitude: 13.405, sourceNames: ["Demo source"],
    firstSeenAt: new Date(now - 53_000).toISOString(), expiresAt: new Date(now + 7_000).toISOString(),
    capitalOrigin: { location: "Johannesburg, South Africa", latitude: -26.2041, longitude: 28.0473 },
  },
  {
    id: "demo-005", category: "launch", title: "New payments product enters market",
    company: "Kinetic Pay", location: "New York, US", market: "United States",
    value: "Market launch", timeAgo: "1m ago",
    summary: "An illustrative product launch event.",
    insight: "Demo analysis: launch detection should capture the product, target market, availability, and original announcement rather than infer revenue.",
    investor: "Independent", confidence: 86, evidenceStatus: "reported",
    latitude: 40.7128, longitude: -74.006, sourceNames: ["Demo source"],
    firstSeenAt: new Date(now - 60_000).toISOString(), expiresAt: new Date(now).toISOString(),
  },
  {
    id: "demo-006", category: "deal", title: "Distribution partnership signed",
    company: "Cloudline", location: "Tokyo, Japan", market: "Asia Pacific",
    value: "$32M est.", timeAgo: "1m ago",
    summary: "An illustrative partnership event. Estimated values must be explicitly distinguished from disclosed transaction values.",
    insight: "Demo analysis: the production system should never turn an estimate into a disclosed deal value.",
    investor: "Nexa Systems", confidence: 76, evidenceStatus: "unverified",
    latitude: 35.6762, longitude: 139.6503, sourceNames: ["Demo source"],
    firstSeenAt: new Date(now - 75_000).toISOString(), expiresAt: new Date(now - 15_000).toISOString(),
    capitalOrigin: { location: "Bengaluru, India", latitude: 12.9716, longitude: 77.5946 },
  },
  {
    id: "demo-007", category: "funding", title: "Growth investment in health technology",
    company: "Pulse Health", location: "Dubai, UAE", market: "Middle East",
    value: "$42M", timeAgo: "2m ago",
    summary: "An illustrative growth investment event.",
    insight: "Demo analysis: cross-border investment requires careful normalization of currencies, entities, and jurisdictions.",
    investor: "Crescent Ventures", confidence: 89, evidenceStatus: "reported",
    latitude: 25.2048, longitude: 55.2708, sourceNames: ["Demo source"],
    firstSeenAt: new Date(now - 120_000).toISOString(), expiresAt: new Date(now - 60_000).toISOString(),
    capitalOrigin: { location: "Istanbul, Türkiye", latitude: 41.0082, longitude: 28.9784 },
  },
];
