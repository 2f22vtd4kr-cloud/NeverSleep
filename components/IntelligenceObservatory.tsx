"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { IntelligenceStats, InsightEvent } from "@/lib/intelligence-stats";

type LoadState = "loading" | "ready" | "unavailable";

function formatAmount(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString("en-US")} ${currency}`;
  }
}

function EventAttribution({ event }: { event: InsightEvent }) {
  const companies = event.companies.slice(0, 3).join(" · ");
  return <div className="insight-event-context">
    {companies && <span>{companies}</span>}
    {event.source && <a href={event.source.url} target="_blank" rel="noreferrer">
      {event.source.publisher} <span aria-hidden="true">↗</span>
    </a>}
  </div>;
}

function EmptyValue({ children }: { children: ReactNode }) {
  return <div className="insight-value insight-value-empty">{children}</div>;
}

export function IntelligenceObservatory() {
  const [stats, setStats] = useState<IntelligenceStats | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("loading");

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;

    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      controller?.abort();
      controller = new AbortController();
      try {
        const response = await fetch("/api/intelligence-stats", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Intelligence stats request failed: ${response.status}`);
        const payload = await response.json() as IntelligenceStats;
        if (!active) return;
        setStats(payload);
        setLoadState("ready");
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === "AbortError")) return;
        setStats(null);
        setLoadState("unavailable");
      }
    };

    void refresh();
    const interval = window.setInterval(() => void refresh(), 60_000);
    const onVisibility = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      controller?.abort();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const hasVerifiedActivity = !!stats && stats.verifiedEventCount > 0;
  const emptyMessage = loadState === "loading"
    ? "Loading verified intelligence"
    : loadState === "unavailable" || stats?.storeStatus === "unavailable"
      ? "Live intelligence is temporarily unavailable"
      : stats?.storeStatus === "not_configured"
        ? "Live research store is not configured"
        : "No verified activity in the last 24 hours";

  return <section className="observatory" aria-label="Financial intelligence insights" aria-busy={loadState === "loading"}>
    <div className="observatory-grid">
      <article className="insight-card insight-live-card" aria-label="Largest recent financial event">
        <div className="insight-copy">
          <div className="insight-eyebrow">LARGEST FINANCIAL EVENT · 24H</div>
          {stats?.largestDeal ? <>
            <div className="insight-value">{formatAmount(stats.largestDeal.amount, stats.largestDeal.currency)}</div>
            <h3>{stats.largestDeal.title}</h3>
            <p className="insight-card-description">{stats.largestDeal.amountKind === "estimated" ? "Estimated value" : "Disclosed value"} · {stats.largestDeal.evidenceStatus}</p>
            <EventAttribution event={stats.largestDeal} />
          </> : <><EmptyValue>—</EmptyValue><h3>No verified transaction value yet</h3><p className="insight-card-description">{hasVerifiedActivity ? "No comparable transaction value is disclosed in this window" : emptyMessage}</p></>}
        </div>
      </article>

      <article className="insight-card insight-live-card" aria-label="Youngest money-maker">
        <div className="insight-copy">
          <div className="insight-eyebrow">YOUNGEST MONEY-MAKER</div>
          <EmptyValue>Not yet verified</EmptyValue>
          <h3>No sourced age claims collected</h3>
          <p className="insight-card-description">
            {stats?.youngestPersonAge.explanation ?? "We only publish an age when a permitted source explicitly states it and the person’s financial role is documented."}
          </p>
        </div>
      </article>

      <article className="insight-card insight-live-card" aria-label="Most active financial category">
        <div className="insight-copy">
          <div className="insight-eyebrow">MOST ACTIVE CATEGORY · 24H</div>
          {stats?.hottestTheme ? <>
            <div className="insight-value">{stats.hottestTheme.count.toLocaleString("en-US")}</div>
            <h3>{stats.hottestTheme.label}</h3>
            <p className="insight-card-description">{stats.hottestTheme.sharePercent}% of verified events · {stats.verifiedEventCount} total</p>
            {stats.hottestTheme.events[0] && <EventAttribution event={stats.hottestTheme.events[0]} />}
          </> : <><EmptyValue>—</EmptyValue><h3>No verified category yet</h3><p className="insight-card-description">{hasVerifiedActivity ? "No category breakdown available" : emptyMessage}</p></>}
        </div>
      </article>

      <article className="insight-card insight-live-card" aria-label="Unusual financial signal">
        <div className="insight-copy">
          <div className="insight-eyebrow">UNUSUAL FINANCIAL SIGNAL · 24H</div>
          {stats?.unusualSignal ? <>
            <div className="insight-value insight-value-title">{stats.unusualSignal.label}</div>
            <h3>{stats.unusualSignal.title}</h3>
            <p className="insight-card-description">{stats.unusualSignal.evidenceStatus} · {stats.unusualSignal.eventType.replaceAll("_", " ")}</p>
            <EventAttribution event={stats.unusualSignal} />
          </> : <><EmptyValue>—</EmptyValue><h3>No qualifying signal yet</h3><p className="insight-card-description">{hasVerifiedActivity ? "No statistically unusual category yet" : emptyMessage}</p></>}
        </div>
      </article>
    </div>
  </section>;
}
