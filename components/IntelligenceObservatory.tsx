"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createPortal } from "react-dom";
import useSWR from "swr";
import { ExternalLink, X } from "lucide-react";
import type { IntelligenceStats } from "@/lib/intelligence-stats";

const fetcher = async (url: string): Promise<IntelligenceStats> => {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok && response.status !== 503) throw new Error("Could not load intelligence statistics");
  return response.json() as Promise<IntelligenceStats>;
};

type WidgetId = "theme" | "deal" | "unusual" | "founder";
type Widget = { id: WidgetId; eyebrow: string; title: string; value: string; detail: string; accent?: boolean };

function money(value: number, currency: string, kind: "disclosed" | "estimated"): string {
  const formatted = new Intl.NumberFormat("en-US", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(value);
  return kind === "estimated" ? `${formatted} est.` : formatted;
}

export function IntelligenceObservatory() {
  const { data, isLoading } = useSWR<IntelligenceStats>("/api/intelligence-stats", fetcher, {
    refreshInterval: 60_000, revalidateOnFocus: true, revalidateOnReconnect: true, refreshWhenHidden: false,
  });
  const [expanded, setExpanded] = useState<WidgetId | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();
  const returnFocus = useRef<HTMLElement | null>(null);

  const widgets = useMemo<Widget[]>(() => {
    const theme = data?.hottestTheme;
    const deal = data?.largestDeal;
    const unusual = data?.unusualSignal;
    return ([
      {
        id: "theme", eyebrow: "MARKET PULSE", title: "Most active event category",
        value: theme ? theme.label : "No live category data",
        detail: theme ? `Most accepted records in the current 24-hour sample are ${theme.label.toLowerCase()}.` : data?.storeStatus === "unavailable" ? "Live category data is temporarily unavailable." : data?.storeStatus === "not_configured" ? "Live research is not connected in this environment." : "Category data will appear when live research records are available.",
      },
      {
        id: "deal", eyebrow: "CAPITAL MOVEMENT", title: "Largest reported transaction",
        value: deal ? money(deal.amount, deal.currency, deal.amountKind) : "No reported deal",
        detail: deal ? `${deal.summary} Amount: ${deal.amountKind === "estimated" ? "estimated" : "reported"} in ${deal.currency}. Currency values are not converted when a reliable rate is unavailable.` : "No comparable reported transaction is available in the current live data.",
      },
      {
        id: "unusual", eyebrow: "OUTLIER RADAR", title: "Most unusual signal",
        value: unusual ? unusual.title : "No unusual signal",
        detail: unusual ? `${unusual.summary} Its category is the least frequent in the current sample, with enough records available for comparison.` : "There is not enough live event data to identify an outlier yet.",
      },
      {
        id: "founder", eyebrow: "PEOPLE & FINANCE", title: "Youngest money-maker",
        value: "Not collected",
        detail: data?.youngestPersonAge.explanation ?? "The current canonical event schema does not collect founder ages. This widget will only become available after a permitted source explicitly states a person’s age in a meaningful financial role, the claim can be attributed, and a privacy review approves its display. No age is inferred from a name, photograph or profile.",
      },
    ] as Widget[]);
  }, [data]);

  const openExpanded = useCallback((id: WidgetId) => { returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; setExpanded(id); }, []);
  const closeExpanded = useCallback(() => { setExpanded(null); requestAnimationFrame(() => returnFocus.current?.focus()); }, []);
  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const inerted: { element: HTMLElement; wasInert: boolean }[] = [];
    // The dialog is portalled to body, so explicitly isolate the Observatory content
    // as well as the other page roots from assistive technology and keyboard focus.
    for (const selector of [".observatory", ".observatory-heading"]) {
      const element = document.querySelector<HTMLElement>(selector);
      if (element && !inerted.some((item) => item.element === element)) {
        inerted.push({ element, wasInert: element.inert });
        element.inert = true;
      }
    }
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

  const selected = widgets.find((widget) => widget.id === expanded);
  if (widgets.length === 0) return null;
  return <section className="observatory" aria-label="Financial insights">
    <div className="observatory-grid">
      {widgets.map((widget) => <motion.article
        key={widget.id}
        layout
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        className={`insight-card ${widget.accent ? "insight-card-featured" : ""}`}
        onClick={() => openExpanded(widget.id)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openExpanded(widget.id); }
        }}
        whileTap={reduceMotion ? undefined : { scale: 0.985 }}
        transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.7 }}
      >
        <div className="insight-copy">
          <span className="insight-eyebrow">{widget.eyebrow}</span>
          <h3>{widget.title}</h3>
          <div className={`insight-value ${widget.id === "unusual" ? "insight-value-title" : ""}`} title={widget.value}>{isLoading ? "Loading…" : widget.value}</div>
        </div>
      </motion.article>)}
    </div>
    {selected && createPortal(<AnimatePresence>
      <motion.div key="insight-backdrop" className="insight-modal-backdrop"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: reduceMotion ? 0.12 : 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={(event) => { if (event.target === event.currentTarget) closeExpanded(); }}>
        <motion.div className="insight-modal" role="dialog" aria-modal="true" aria-labelledby="insight-modal-title"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.99 }}
          transition={{ type: "spring", stiffness: 360, damping: 32, mass: 0.8 }}>
          <div className="insight-modal-top"><button ref={closeRef} type="button" onClick={closeExpanded} aria-label="Close insight"><X size={20} /></button></div>
          <h3 id="insight-modal-title">{selected.title}</h3>
          <div className="insight-modal-value">{selected.value}</div>
          <p style={{ color: "#3d4246", transition: "none" }}>{selected.detail}</p>
          {selected.id === "theme" && data?.hottestTheme && <div className="insight-event-list">
            <h4>Accepted events in this category</h4>
            {data.hottestTheme.events.map((event) => <article key={event.id} className="insight-event">
              <strong>{event.title}</strong>
              <span>{event.companies.join(" · ")}</span>
              {event.publishedAt && <small>{new Date(event.publishedAt).toLocaleDateString()}</small>}
              {event.source && <a href={event.source.url} target="_blank" rel="noreferrer">Source: {event.source.publisher} <ExternalLink size={12} /></a>}
            </article>)}
          </div>}
          {selected.id === "deal" && data?.largestDeal && <div className="insight-evidence">
            {data.largestDeal.companies.length > 0 && <span>Parties: {data.largestDeal.companies.join(" · ")}</span>}
            {data.largestDeal.publishedAt && <span>Announced: {new Date(data.largestDeal.publishedAt).toLocaleDateString()}</span>}
          </div>}
          {selected.id === "unusual" && data?.unusualSignal && <div className="insight-evidence">
            {data.unusualSignal.publishedAt && <span>Observed: {new Date(data.unusualSignal.publishedAt).toLocaleDateString()}</span>}
          </div>}
          {selected.id === "deal" && data?.largestDeal?.source && <a className="insight-source" href={data.largestDeal.source.url} target="_blank" rel="noreferrer">Source: {data.largestDeal.source.publisher}<ExternalLink size={14} /></a>}
          {selected.id === "unusual" && data?.unusualSignal?.source && <a className="insight-source" href={data.unusualSignal.source.url} target="_blank" rel="noreferrer">Source: {data.unusualSignal.source.publisher}<ExternalLink size={14} /></a>}
          <div className="insight-modal-foot"><button type="button" onClick={closeExpanded} aria-label="Close insight" style={{ color: "#2f3944", backgroundColor: "#f8fafc", transition: "none" }}>Close</button></div>
        </motion.div>
      </motion.div>
    </AnimatePresence>, document.body)}
  </section>;
}
