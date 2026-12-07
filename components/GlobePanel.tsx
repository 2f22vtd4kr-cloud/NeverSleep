"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from "react";
import { ChevronDown, Menu, Pause, Play } from "lucide-react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import type { ActivityEvent } from "@/lib/demo-data";
import { formatCategory } from "@/lib/event-format";
import {
  DEFAULT_FRAME, DEFAULT_VIEW, composeFrame, interpolateView, isInView, normalizeView,
  type GlobeView,
} from "@/lib/globe-geometry";
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/use-media-query";
import { MapKey } from "./MapKey";
import type { SolarPhase } from "@/lib/solar-time";
import { solarPhaseForView } from "@/lib/solar-time";

const GlobeRenderer = dynamic(() => import("./GlobeRenderer"), { ssr: false, loading: () => <p className="globe-status" role="status">Loading map…</p> });

/** Duration of the centre-on-selection transition; skipped entirely under reduced motion. */
const FOCUS_DURATION_MS = 450;

interface GlobePanelProps {
  events: ActivityEvent[];
  demoMode?: boolean;
  selectedId: string | null;
  onSelect: (event: ActivityEvent) => void;
  onOpenFeed: () => void;
  feedOpen: boolean;
  toggleRef?: Ref<HTMLButtonElement>;
  newEventIds?: string[];
  onSolarPhaseChange?: (phase: SolarPhase) => void;
}


/** Catches renderer failures so the feed and details keep working. */
class RendererBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error("Globe renderer failed", error); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** Text fallback when the map cannot render: the same events, still selectable, with their fixture coordinates. */
function GlobeFallback({ events, selectedId, onSelect }: Pick<GlobePanelProps, "events" | "selectedId" | "onSelect">) {
  return <div className="globe-fallback" role="region" aria-label="Map unavailable — event locations">
    <p>The map could not be displayed. Event locations are listed instead.</p>
    <ul>{events.map((event) => <li key={event.id}>
      <button onClick={() => onSelect(event)} aria-pressed={event.id === selectedId}>
        <span>{event.company}</span><span>{formatCategory(event.category)} · {event.location}</span>
        <span>{event.latitude.toFixed(2)}, {event.longitude.toFixed(2)}</span>
      </button>
    </li>)}</ul>
  </div>;
}

function trackGlassReflection(event: ReactPointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const bounds = event.currentTarget.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  event.currentTarget.style.setProperty("--glass-x", `${((event.clientX - bounds.left) / bounds.width) * 100}%`);
  event.currentTarget.style.setProperty("--glass-y", `${((event.clientY - bounds.top) / bounds.height) * 100}%`);
}

function resetGlassReflection(event: ReactPointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--glass-x");
  event.currentTarget.style.removeProperty("--glass-y");
}

/**
 * Globe interaction boundary. Owns view state (centre, zoom, key disclosure, route replay); event selection is owned by the caller.
 * The renderer is lazy-loaded and isolated behind an error boundary.
 */
export function GlobePanel({ events, demoMode = true, selectedId, onSelect, onOpenFeed, feedOpen, toggleRef, newEventIds = [], onSolarPhaseChange }: GlobePanelProps) {
  const [view, setView] = useState<GlobeView>(DEFAULT_VIEW);
  const [showKey, setShowKey] = useState(false);
  const [routesPaused, setRoutesPaused] = useState(false);
  const [solarPhase, setSolarPhase] = useState<SolarPhase>("day");
  // Server value is `true` so no transition runs before the real preference is known.
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY, true);
  const viewRef = useRef(view);
  viewRef.current = view;
  const eventsRef = useRef(events);
  eventsRef.current = events;
  const animationFrame = useRef<number | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: DEFAULT_FRAME.width, height: DEFAULT_FRAME.height });
  const demoEvents = demoMode;
  const frame = useMemo(() => composeFrame(size.width, size.height), [size]);

  // The renderer draws in CSS pixels at the canvas's measured size.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);
      if (width > 0 && height > 0) setSize((current) => current.width === width && current.height === height ? current : { width, height });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  const cancelTransition = () => { if (animationFrame.current !== null) { cancelAnimationFrame(animationFrame.current); animationFrame.current = null; } };
  const moveTo = useCallback((target: GlobeView) => {
    cancelTransition();
    const to = normalizeView(target);
    if (reducedMotion) { setView(to); return; }
    const from = viewRef.current;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / FOCUS_DURATION_MS);
      setView(interpolateView(from, to, 1 - (1 - t) ** 3));
      animationFrame.current = t < 1 ? requestAnimationFrame(step) : null;
    };
    animationFrame.current = requestAnimationFrame(step);
  }, [reducedMotion]);
  /** User-driven view changes interrupt any running transition. */
  const changeView = useCallback((update: (view: GlobeView) => GlobeView) => { cancelTransition(); setView(update); }, []);
  const reset = useCallback(() => moveTo(DEFAULT_VIEW), [moveTo]);
  const focusPoint = useCallback((latitude: number, longitude: number, zoomFactor: number) =>
    moveTo({ latitude, longitude, zoom: viewRef.current.zoom * zoomFactor }), [moveTo]);

  // Selecting an event anywhere (feed, marker, details) centres it on the globe.
  useEffect(() => {
    const event = eventsRef.current.find((item) => item.id === selectedId);
    if (event) moveTo({ latitude: event.latitude, longitude: event.longitude, zoom: viewRef.current.zoom });
  }, [selectedId, moveTo]);
  useEffect(() => cancelTransition, []);

  const visibleCount = events.filter((event) => isInView(event, view, frame)).length;
  const routesPlaying = !routesPaused && !reducedMotion;

  useEffect(() => {
    if (!onSolarPhaseChange) return;
    const update = () => {
      const phase = solarPhaseForView(new Date(), { latitude: view.latitude, longitude: view.longitude });
      setSolarPhase(phase);
      onSolarPhaseChange(phase);
    };
    update();
    const interval = window.setInterval(update, 60_000);
    return () => window.clearInterval(interval);
  }, [view.latitude, view.longitude, onSolarPhaseChange]);

  return <section className="globe-panel" aria-label="Global activity map" onPointerMove={trackGlassReflection} onPointerLeave={resetGlassReflection}>
    <div className="globe-canvas" ref={canvasRef}>
      <div className="globe-toolbar">
      {/* Nothing replays under reduced motion, so there is nothing to pause. */}
      {!reducedMotion && <GlassButton asChild size="md" tint={0.34} className="glass-control" backdrop=".globe-canvas" live except=".globe-toolbar, .map-key">
        <button className="icon-control" onClick={() => setRoutesPaused((paused) => !paused)} aria-label={routesPaused ? "Play route replay" : "Pause route replay"}>
          {routesPaused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        </button>
      </GlassButton>}
      <GlassButton asChild size="md" material="clear" tint={0.42} className="glass-control" backdrop=".globe-canvas" live except=".globe-toolbar, .map-key">
        <button className={`key-control ${showKey ? "is-active" : ""}`} onClick={() => setShowKey((value) => !value)} aria-expanded={showKey} aria-controls="map-key">Key <ChevronDown size={16} aria-hidden="true" className="disclosure-chevron" /></button>
      </GlassButton>
      <GlassButton asChild size="md" material="clear" tint={0.42} className="glass-control" backdrop=".globe-canvas" live except=".globe-toolbar, .map-key">
        <button ref={toggleRef} className="globe-menu-toggle mobile-feed-toggle" onClick={onOpenFeed} aria-label="Scroll to activity feed" aria-expanded={feedOpen} aria-controls="activity-feed"><Menu size={20} strokeWidth={1.8} aria-hidden="true" /></button>
      </GlassButton>
      </div>
      <RendererBoundary fallback={<GlobeFallback events={events} selectedId={selectedId} onSelect={onSelect} />}>
        <GlobeRenderer events={events} demoMode={demoMode} selectedId={selectedId} onSelect={onSelect} view={view} frame={frame} onViewChange={changeView} onFocusPoint={focusPoint} onReset={reset}
          routesPlaying={routesPlaying} animate={!reducedMotion} newEventIds={newEventIds} solarPhase={solarPhase} />
      </RendererBoundary>
      {events.length === 0 && <p className="globe-empty" role="status">No {demoEvents ? "demo events" : "accepted events"} match the current search or filter.</p>}
      <p id="globe-help" className="globe-instruction">Drag to rotate · click a marker to inspect</p>
      <MapKey visible={showKey} demo={demoEvents} />
    </div>
    <div className="globe-footer">
      <span>{visibleCount} of {events.length} {demoEvents ? "demo events" : "accepted events"} in view</span>
      <span>Zoom {view.zoom.toFixed(1)}× · {demoEvents ? "fixture" : "reported"} coordinates</span>
    </div>
  </section>;
}
