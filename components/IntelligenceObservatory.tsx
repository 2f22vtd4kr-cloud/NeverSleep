"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import useSWR from "swr";
import { ArrowUpRight, Clock3, Compass, DollarSign, ExternalLink, Flame, Info, Users, X } from "lucide-react";
import { ObservatoryGlassCard } from "@/components/ObservatoryGlassCard";
import type { IntelligenceStats } from "@/lib/intelligence-stats";

const fetcher = async (url: string): Promise<IntelligenceStats> => {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok && response.status !== 503) throw new Error("Could not load intelligence statistics");
  return response.json() as Promise<IntelligenceStats>;
};

type WidgetId = "theme" | "deal" | "unusual" | "founder";
type Widget = { id: WidgetId; eyebrow: string; title: string; value: string; note: string; icon: typeof Flame; detail: string; accent?: boolean };
type DragState = { id: WidgetId; pointerId: number; startX: number; startY: number; lastX: number; lastY: number; lastAt: number; vx: number; vy: number; moved: boolean };

function money(value: number, currency: string, kind: "disclosed" | "estimated"): string {
  const formatted = new Intl.NumberFormat("en-US", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(value);
  return kind === "estimated" ? `${formatted} est.` : formatted;
}

function relativeWindow(startsAt: string): string {
  const date = new Date(startsAt);
  return Number.isNaN(date.getTime()) ? "Last 24 hours" : `Since ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

export function IntelligenceObservatory() {
  const { data, error, isLoading, mutate } = useSWR<IntelligenceStats>("/api/intelligence-stats", fetcher, {
    refreshInterval: 60_000, revalidateOnFocus: true, revalidateOnReconnect: true, refreshWhenHidden: false,
  });
  const [expanded, setExpanded] = useState<WidgetId | null>(null);
  const [dragging, setDragging] = useState<WidgetId | null>(null);
  const [impulse, setImpulse] = useState<{ x: number; y: number; key: number; source: WidgetId } | null>(null);
  const drag = useRef<DragState | null>(null);
  const impulseTimer = useRef<number | null>(null);
  const nativeDragCleanup = useRef<(() => void) | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Listen at window capture level from mount time. The Liquid Glass canvas can
  // capture/retarget pointer events before React's delegated handlers see them.
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const shell = target.closest<HTMLElement>(".insight-card-shell");
      const id = shell?.dataset.widgetId as WidgetId | undefined;
      if (!id || target.closest("button, a, input, summary, [data-no-drag]")) return;
      drag.current = { id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY, lastAt: performance.now(), vx: 0, vy: 0, moved: false };
    };
    const onMove = (event: PointerEvent) => {
      const state = drag.current;
      if (!state || state.pointerId !== event.pointerId) return;
      if (Math.abs(event.clientX - state.startX) + Math.abs(event.clientY - state.startY) > 7) state.moved = true;
      if (!state.moved) return;
      event.preventDefault();
      const now = performance.now(), dt = Math.max(1, now - state.lastAt);
      state.vx = (event.clientX - state.lastX) / dt;
      state.vy = (event.clientY - state.lastY) / dt;
      state.lastX = event.clientX; state.lastY = event.clientY; state.lastAt = now;
      setDragging(state.id);
    };
    const onEnd = (event: PointerEvent) => {
      const state = drag.current;
      if (!state || state.pointerId !== event.pointerId) return;
      drag.current = null;
      setDragging(null);
      if (!state.moved) return;
      if (!reducedMotion.current) {
        setImpulse({ x: state.vx * 20, y: state.vy * 20, key: Date.now(), source: state.id });
        if (impulseTimer.current !== null) window.clearTimeout(impulseTimer.current);
        impulseTimer.current = window.setTimeout(() => setImpulse(null), 700);
      }
    };
    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove, { capture: true, passive: false });
    window.addEventListener("pointerup", onEnd, true);
    window.addEventListener("pointercancel", onEnd, true);
    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onEnd, true);
      window.removeEventListener("pointercancel", onEnd, true);
    };
  }, []);
  const returnFocus = useRef<HTMLElement | null>(null);
  const reducedMotion = useRef(false);

  useEffect(() => () => { if (impulseTimer.current !== null) window.clearTimeout(impulseTimer.current); nativeDragCleanup.current?.(); }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = query.matches;
    const update = () => { reducedMotion.current = query.matches; };
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const widgets = useMemo<Widget[]>(() => {
    const theme = data?.hottestTheme;
    const deal = data?.largestDeal;
    const unusual = data?.unusualSignal;
    const storeNote = data?.storeStatus === "unavailable" ? "Research store unavailable" : data?.storeStatus === "not_configured" ? "Live research not configured" : null;
    return [
      {
        id: "theme", eyebrow: "MARKET PULSE", title: "Most active event category",
        value: theme ? theme.label : "Awaiting accepted activity",
        note: theme ? `${theme.count} accepted ${theme.count === 1 ? "event" : "events"} · ${theme.sharePercent}% of the 24h sample` : storeNote ?? "No accepted events in this window",
        icon: Flame, accent: true,
        detail: theme ? `${theme.label} is the most frequently observed event category in the accepted 24-hour sample. The current canonical taxonomy measures event types rather than industry sectors or investment themes; this is a count of accepted records, not a prediction, market-size estimate or investment recommendation.` : data?.storeStatus === "unavailable" ? "The research store is currently unavailable, so no live category ranking can be calculated." : data?.storeStatus === "not_configured" ? "Live research is not configured in this environment. No fixture data is substituted for accepted events." : "This signal appears when accepted research events are available in the last 24 hours.",
      },
      {
        id: "deal", eyebrow: "CAPITAL MOVEMENT", title: "Largest reported transaction",
        value: deal ? money(deal.amount, deal.currency, deal.amountKind) : "Not reported",
        note: deal ? `${deal.title} · ${deal.amountKind === "estimated" ? "Estimated amount" : "Disclosed amount"}` : storeNote ?? "No comparable deal value accepted in 24h",
        icon: DollarSign,
        detail: deal ? `${deal.summary} The amount is ${deal.amountKind === "estimated" ? "an estimate" : "disclosed by the cited record"}. Values are compared in USD where available; otherwise only within a single common currency. No foreign-exchange conversion is guessed.` : "Only disclosed or explicitly estimated funding, acquisition and commercial-deal amounts are eligible. If currencies cannot be compared reliably, the widget stays empty rather than ranking unlike values.",
      },
      {
        id: "unusual", eyebrow: "OUTLIER RADAR", title: "Most unusual signal",
        value: unusual ? unusual.title : "No outlier detected",
        note: unusual ? unusual.label : data?.storeStatus === "available" ? "Needs more accepted events to compare" : storeNote ?? "Needs more accepted events to compare",
        icon: Compass,
        detail: unusual ? `${unusual.summary} This is a transparent rarity signal: its event category is the least frequent among accepted pipeline events in the current 24-hour window, with at least four records across two or more categories. It is not a subjective AI score.` : "The observatory identifies an unusual signal by looking for the least frequent accepted event category in the current window. No category can be called unusual until there is enough evidence to compare.",
      },
      {
        id: "founder", eyebrow: "PEOPLE & FINANCE", title: "Youngest money-maker",
        value: "Not yet measured",
        note: "Verified ages are not collected in the event schema",
        icon: Users,
        detail: data?.youngestPersonAge.explanation ?? "The current canonical event schema does not collect founder ages. This widget will only become available after a permitted source explicitly states a person’s age in a meaningful financial role, the claim can be attributed, and a privacy review approves its display. No age is inferred from a name, photograph or profile.",
      },
    ];
  }, [data]);

  const openExpanded = useCallback((id: WidgetId) => { returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; setExpanded(id); }, []);
  const closeExpanded = useCallback(() => { setExpanded(null); requestAnimationFrame(() => returnFocus.current?.focus()); }, []);
  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const inerted: { element: HTMLElement; wasInert: boolean }[] = [];
    let active: HTMLElement | null = closeRef.current?.closest<HTMLElement>(".insight-modal") ?? null;
    while (active && active !== document.body && active.parentElement) {
      for (const sibling of Array.from(active.parentElement.children)) {
        if (sibling instanceof HTMLElement && sibling !== active) {
          inerted.push({ element: sibling, wasInert: sibling.inert });
          sibling.inert = true;
        }
      }
      active = active.parentElement;
    }
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { closeExpanded(); return; }
      if (event.key !== "Tab") return;
      const dialog = document.querySelector<HTMLElement>(".insight-modal");
      if (!dialog) return;
      const focusable = [...dialog.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      for (const item of inerted) item.element.inert = item.wasInert;
      document.body.style.overflow = previousOverflow;
    };
  }, [expanded, closeExpanded]);

  const beginDrag = (id: WidgetId, event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, a, input, summary, [data-no-drag]")) return;
    drag.current = { id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, lastX: event.clientX, lastY: event.clientY, lastAt: performance.now(), vx: 0, vy: 0, moved: false };
    // Track through window capture too: the Liquid Glass canvas can become the pointer target.
    nativeDragCleanup.current?.();
    const onNativeMove = (nativeEvent: PointerEvent) => moveDrag(nativeEvent as unknown as ReactPointerEvent<HTMLElement>);
    const onNativeEnd = (nativeEvent: PointerEvent) => {
      endDrag(nativeEvent as unknown as ReactPointerEvent<HTMLElement>);
      nativeDragCleanup.current?.();
      nativeDragCleanup.current = null;
    };
    window.addEventListener("pointermove", onNativeMove, true);
    window.addEventListener("pointerup", onNativeEnd, true);
    window.addEventListener("pointercancel", onNativeEnd, true);
    nativeDragCleanup.current = () => {
      window.removeEventListener("pointermove", onNativeMove, true);
      window.removeEventListener("pointerup", onNativeEnd, true);
      window.removeEventListener("pointercancel", onNativeEnd, true);
    };
    // The GlassLayer inside this card captures the pointer and owns the actual refraction,
    // rubber-band pull and spring release. This handler only measures release velocity
    // for the restrained neighbouring-card response.
  };
  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const state = drag.current;
    if (!state || state.pointerId !== event.pointerId) return;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    if (Math.abs(dx) + Math.abs(dy) > 7) state.moved = true;
    if (!state.moved) return;
    event.preventDefault();
    const now = performance.now();
    const dt = Math.max(1, now - state.lastAt);
    state.vx = (event.clientX - state.lastX) / dt;
    state.vy = (event.clientY - state.lastY) / dt;
    state.lastX = event.clientX; state.lastY = event.clientY; state.lastAt = now;
    setDragging(state.id);
    // High-frequency pointer motion stays in refs; the upstream Liquid Glass engine
    // renders the held surface without React state updates on every move.
  };
  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const state = drag.current;
    if (!state || state.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragging(null);
    // The active glass itself springs home through the shared Liquid Glass engine.
    if (state.moved) {
      event.preventDefault();
      if (!reducedMotion.current) {
        const key = Date.now();
        setImpulse({ x: state.vx * 20, y: state.vy * 20, key, source: state.id });
        if (impulseTimer.current !== null) window.clearTimeout(impulseTimer.current);
        impulseTimer.current = window.setTimeout(() => setImpulse(null), 700);
      }
    }
  };

  const selected = widgets.find((widget) => widget.id === expanded);
  const countLabel = data?.storeStatus === "available" ? `${data.verifiedEventCount} accepted events` : data?.storeStatus === "unavailable" ? "Live data unavailable" : "Awaiting live data";
  return <section className="observatory" aria-labelledby="observatory-title">
    <div className="observatory-heading">
      <div><div className="observatory-kicker"><span className="observatory-live-dot" /> INTELLIGENCE OBSERVATORY</div>
        <h2 id="observatory-title">Signals worth a closer look<span className="observatory-period">24H</span></h2>
        <p>Four focused indicators from the accepted event stream.</p>
      </div>
      <div className="observatory-status"><span>{countLabel}</span><button type="button" onClick={() => void mutate()} aria-label="Refresh intelligence statistics" title="Refresh"><Clock3 size={15} /></button></div>
    </div>
    <div className="observatory-grid">
      {widgets.map((widget, index) => {
        const Icon = widget.icon;
        return <div key={widget.id}
          data-widget-id={widget.id} className={`insight-card-shell ${dragging === widget.id ? "is-dragging" : ""} ${impulse && impulse.source !== widget.id ? "is-impulsed" : ""}`}
          style={impulse && impulse.source !== widget.id ? {
            "--impulse-x": `${impulse.x * Math.sign(index - widgets.findIndex((item) => item.id === impulse.source)) / Math.max(1, Math.abs(index - widgets.findIndex((item) => item.id === impulse.source))) * 0.55}px`,
            "--impulse-y": `${impulse.y * 0.3}px`,
            "--impulse-rotation": `${Math.sign(index - widgets.findIndex((item) => item.id === impulse.source)) * Math.min(0.5, Math.abs(impulse.x) * 0.015)}deg`,
          } as React.CSSProperties : undefined}
          >
          <ObservatoryGlassCard className={`insight-card ${widget.accent ? "insight-card-featured" : ""}`} backdrop=".observatory" blur={4} tint={0.72} swell pull optics={{ shadow: 0, refraction: 0.72, dispersion: 0, light: 0.55 }}>
          <div className="insight-card-top"><span className="insight-icon"><Icon size={16} strokeWidth={1.8} /></span><span className="insight-eyebrow">{widget.eyebrow}</span><span className="insight-index">0{index + 1}</span></div>
          <h3>{widget.title}</h3>
          <div className={`insight-value ${widget.id === "unusual" ? "insight-value-title" : ""}`} title={widget.value}>{isLoading ? "Reading signals…" : widget.value}</div>
          <p className="insight-note">{isLoading ? "Checking the accepted event stream…" : error ? data ? "Refresh failed · showing last available data" : "Could not load live intelligence data" : widget.note}</p>
          <button className="insight-open" type="button" onClick={() => openExpanded(widget.id)} aria-label={`Open ${widget.title} details`}><span>Explore signal</span><ArrowUpRight size={16} /></button>
          {impulse && !reducedMotion.current && <span key={impulse.key} className="insight-impulse" aria-hidden="true" style={{ "--impulse-x": `${impulse.x}px`, "--impulse-y": `${impulse.y}px` } as React.CSSProperties} />}
          </ObservatoryGlassCard>
        </div>;
      })}
    </div>
    <div className="observatory-foot"><span>{data ? relativeWindow(data.window.startsAt) : "24-hour observation window"}</span><span>Source-grounded · Updated every minute</span></div>
    {selected && <div className="insight-modal-backdrop" onClick={(event) => { if (event.target === event.currentTarget) closeExpanded(); }}>
      <ObservatoryGlassCard className="insight-modal" role="dialog" aria-modal="true" aria-labelledby="insight-modal-title" backdrop=".observatory-grid" blur={8} tint={0.72} optics={{ shadow: 0, refraction: 0.48, dispersion: 0, light: 0.45, dark: { tintColor: "#f8fbff", tint: 0.72, borderColor: "#ffffff", borderAlpha: 0.82, outlineColor: "#1d2b3a", outlineAlpha: 0.06 } }}>
        <div className="insight-modal-top"><span>{selected.eyebrow}</span><button ref={closeRef} type="button" onClick={closeExpanded} aria-label="Close insight"><X size={20} /></button></div>
        <div className="insight-modal-symbol">{(() => { const Icon = selected.icon; return <Icon size={22} />; })()}</div>
        <h3 id="insight-modal-title">{selected.title}</h3>
        <div className="insight-modal-value">{selected.value}</div>
        <p>{selected.detail}</p>
        {selected.id === "theme" && data?.hottestTheme && <div className="insight-event-list">
          <h4>Accepted events in this category</h4>
          {data.hottestTheme.events.map((event) => <article key={event.id} className="insight-event">
            <strong>{event.title}</strong>
            <span>{event.companies.join(" · ")}</span>
            <small>{event.publishedAt ? new Date(event.publishedAt).toLocaleDateString() : "Publication date not supplied"} · {event.evidenceStatus}</small>
            {event.source && <a href={event.source.url} target="_blank" rel="noreferrer">Source: {event.source.publisher} <ExternalLink size={12} /></a>}
          </article>)}
        </div>}
        {selected.id === "deal" && data?.largestDeal && <div className="insight-evidence">
          <span>Evidence status: {data.largestDeal.evidenceStatus}</span>
          <span>Parties: {data.largestDeal.companies.join(" · ") || "Not specified"}</span>
          <span>Announced: {data.largestDeal.publishedAt ? new Date(data.largestDeal.publishedAt).toLocaleDateString() : "Date not supplied"}</span>
        </div>}
        {selected.id === "unusual" && data?.unusualSignal && <div className="insight-evidence">
          <span>Evidence status: {data.unusualSignal.evidenceStatus}</span>
          <span>Observed: {data.unusualSignal.publishedAt ? new Date(data.unusualSignal.publishedAt).toLocaleDateString() : "Date not supplied"}</span>
        </div>}
        {selected.id === "deal" && data?.largestDeal?.source && <a className="insight-source" href={data.largestDeal.source.url} target="_blank" rel="noreferrer">Source: {data.largestDeal.source.publisher}<ExternalLink size={14} /></a>}
        {selected.id === "unusual" && data?.unusualSignal?.source && <a className="insight-source" href={data.unusualSignal.source.url} target="_blank" rel="noreferrer">Source: {data.unusualSignal.source.publisher}<ExternalLink size={14} /></a>}
        <div className="insight-modal-foot"><span><Info size={14} /> Accepted pipeline records only</span><button type="button" onClick={closeExpanded}>Close</button></div>
      </ObservatoryGlassCard>
    </div>}
  </section>;
}
