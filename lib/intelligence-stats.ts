import type { CanonicalEventType } from "./event-schema";

export type SourceAttribution = { publisher: string; url: string } | null;
export type InsightEvent = {
  id: string;
  title: string;
  summary: string;
  companies: string[];
  publishedAt: string | null;
  eventType: CanonicalEventType;
  evidenceStatus: "reported" | "corroborated" | "confirmed" | "unverified";
  verifiedAt: string;
  source: SourceAttribution;
};

export interface IntelligenceStats {
  generatedAt: string;
  window: { startsAt: string; endsAt: string; hours: 24 };
  storeStatus: "available" | "not_configured" | "unavailable";
  verifiedEventCount: number;
  activitySeries: { hour: string; total: number; categories: Partial<Record<CanonicalEventType, number>> }[];
  lastVerifiedAt: string | null;
  hottestTheme: { eventType: CanonicalEventType; label: string; count: number; sharePercent: number; events: InsightEvent[] } | null;
  largestDeal: (InsightEvent & { amount: number; currency: string; amountKind: "disclosed" | "estimated" }) | null;
  unusualSignal: (InsightEvent & { label: string }) | null;
  youngestPersonAge: { status: "not_collected"; explanation: string };
}
