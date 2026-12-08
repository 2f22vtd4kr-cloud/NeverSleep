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
type Widget = { id: WidgetId; value: string; change: string; detail: string };

const sampleWidgets: Widget[] = [
  { id: "theme", value: "$2.84B", change: "+12.8%", detail: "Illustrative 24-hour capital movement series. Sample values are for visual preview only and are not live financial intelligence." },
  { id: "deal", value: "184", change: "+8.3%", detail: "Illustrative reported transaction count over the last 12 periods. Sample values are not live research." },
  { id: "unusual", value: "7.4×", change: "+2.1×", detail: "Illustrative outlier intensity compared with a sample baseline. This is not a live anomaly score." },
  { id: "founder", value: "38", change: "regions", detail: "Illustrative cross-border activity distribution across selected regions. This is sample data, not a live geographic measurement." },
];

function MiniVisual({ id }: { id: WidgetId }) {
  if (id === "theme") return <svg className="insight-visual insight-visual-area" viewBox="0 0 300 92" preserveAspectRatio="none" role="img" aria-label="Illustrative rising area trend">
    <defs><linearGradient id="sample-area-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="currentColor" stopOpacity=".24"/><stop offset="100%" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
    <path className="insight-area-fill" d="M0 73 C18 70 22 58 40 62 S65 49 82 55 S108 40 126 47 S150 30 169 39 S196 24 214 31 S245 16 260 23 S286 9 300 12 L300 92 L0 92Z"/>
    <path className="insight-area-line" d="M0 73 C18 70 22 58 40 62 S65 49 82 55 S108 40 126 47 S150 30 169 39 S196 24 214 31 S245 16 260 23 S286 9 300 12"/>
    <path className="insight-chart-baseline" d="M0 91H300"/>
  </svg>;
  if (id === "deal") return <svg className="insight-visual insight-visual-bars" viewBox="0 0 300 92" preserveAspectRatio="none" role="img" aria-label="Illustrative transaction volume bars">
    {[35,48,42,61,53,72,58,67,81,64,88,76,91,72,84,68,95,79,87,73].map((h,i)=><rect key={i} x={i*15+2} y={92-h} width="9" height={h} rx="3" className={i>14?"insight-bar insight-bar-strong":"insight-bar"}/>)}
    <path className="insight-chart-baseline" d="M0 91H300"/>
  </svg>;
  if (id === "unusual") return <div className="insight-heatmap" role="img" aria-label="Illustrative activity intensity heatmap">
    {[2,1,3,4,2,1,0,2,3,4,3,1,2,4,5,3,2,1,3,4,5,4,2,1,1,2,4,5,3,2,1,0,2,3,4,5,4,2,1,2,3,4,3,2,1,0,1,2,3,4,5,4,3,2,1,2,3,4,3,2,1,1,2,3,4,5,3,2,1,0,1,2].map((v,i)=><span key={i} data-intensity={v}/>)}
  </div>;
  return <div className="insight-regions" role="img" aria-label="Illustrative regional activity distribution">
    {[["NA",82],["EU",68],["APAC",56],["ME",34],["LATAM",26]].map(([label,width])=><div className="insight-region" key={label}><span>{label}</span><i><b style={{width:width+"%"}}/></i></div>)}
  </div>;
}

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
  return <section className="observatory" aria-label="Illustrative financial visualisations">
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
        <div className="insight-metric-row">
          <div className="insight-value">{widget.value}</div>
          <span className="insight-change">{widget.change}</span>
        </div>
        <MiniVisual id={widget.id} />
        <span className="sr-only">Illustrative sample data, not live</span>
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
          <h3 id="insight-modal-title">Financial signal</h3>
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
