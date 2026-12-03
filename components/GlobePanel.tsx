"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Compass, Minus, Plus, RotateCcw } from "lucide-react";
import type { ActivityEvent } from "@/lib/demo-data";
import { formatCategory } from "@/lib/event-format";
import {
  DEFAULT_FRAME, DEFAULT_VIEW, MAX_ZOOM, MIN_ZOOM, ROTATION_STEP, ZOOM_STEP, interpolateView, isInView, normalizeView, rotateView, zoomView,
  type GlobeFrame, type GlobeView,
} from "@/lib/globe-geometry";
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/lib/use-media-query";
import { MapKey } from "./MapKey";
import { getSolarPhase } from "@/lib/solar-theme";

const GlobeRenderer = dynamic(() => import("./GlobeRenderer"), { ssr: false, loading: () => <p className="globe-status" role="status">Loading map…</p> });

/** Duration of the centre-on-selection transition; skipped entirely under reduced motion. */
const FOCUS_DURATION_MS = 450;

interface GlobePanelProps {
  events: ActivityEvent[];
  selectedId: string | null;
  onSelect: (event: ActivityEvent) => void;
}


/** Catches renderer failures (e.g. map data or SVG errors) so the feed and details keep working. */
class RendererBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error("Globe renderer failed", error); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** Text fallback when the map cannot render: the same events, still selectable, with their fixture coordinates. */
function GlobeFallback({ events, selectedId, onSelect }: GlobePanelProps) {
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

/**
 * Globe interaction boundary. Owns view state (centre, zoom, key disclosure); event selection is owned by the caller.
 * The renderer is lazy-loaded and isolated behind an error boundary.
 */
export function GlobePanel({ events, selectedId, onSelect }: GlobePanelProps) {
  const [view, setView] = useState<GlobeView>(DEFAULT_VIEW);
  const [showKey, setShowKey] = useState(false);
  // Server value is `true` so no transition runs before the real preference is known.
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY, true);
  const viewRef = useRef(view);
  viewRef.current = view;
  const eventsRef = useRef(events);
  eventsRef.current = events;
  const frame = useRef<number | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<GlobeFrame>(DEFAULT_FRAME);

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

  const cancelTransition = () => { if (frame.current !== null) { cancelAnimationFrame(frame.current); frame.current = null; } };
  const moveTo = useCallback((target: GlobeView) => {
    cancelTransition();
    const to = normalizeView(target);
    if (reducedMotion) { setView(to); return; }
    const from = viewRef.current;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / FOCUS_DURATION_MS);
      setView(interpolateView(from, to, 1 - (1 - t) ** 3));
      frame.current = t < 1 ? requestAnimationFrame(step) : null;
    };
    frame.current = requestAnimationFrame(step);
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

  const visibleCount = events.filter((event) => isInView(event, view, size)).length;

  // The ambient palette follows the solar time at the longitude centred in the globe.
  useEffect(() => {
    const updateSky = () => { document.documentElement.dataset.sky = getSolarPhase(viewRef.current.longitude); };
    updateSky();
    const interval = window.setInterval(updateSky, 60_000);
    return () => window.clearInterval(interval);
  }, [view.longitude]);

  return <section className="globe-panel" aria-label="Global activity map">
    <div className="globe-toolbar">
      <div className="globe-toolbar-label"><Compass size={14} aria-hidden="true" /><span>Global view</span><span className="toolbar-separator" aria-hidden="true">/</span><span className="muted">Orthographic · UN-style borders</span></div>
      <div className="globe-actions">
        <button className="text-control" onClick={() => changeView((current) => rotateView(current, -ROTATION_STEP, 0))} aria-label="Rotate globe west"><span aria-hidden="true">←</span> <span>West</span></button>
        <button className="text-control" onClick={() => changeView((current) => rotateView(current, ROTATION_STEP, 0))} aria-label="Rotate globe east"><span>East</span> <span aria-hidden="true">→</span></button>
        <span className="toolbar-rule" aria-hidden="true" />
        <button className="icon-control" onClick={() => changeView((current) => zoomView(current, 1 / ZOOM_STEP))} disabled={view.zoom <= MIN_ZOOM} aria-label="Zoom out"><Minus size={14} aria-hidden="true" /></button>
        <button className="icon-control" onClick={() => changeView((current) => zoomView(current, ZOOM_STEP))} disabled={view.zoom >= MAX_ZOOM} aria-label="Zoom in"><Plus size={14} aria-hidden="true" /></button>
        <button className="icon-control" onClick={reset} aria-label="Reset globe view"><RotateCcw size={14} aria-hidden="true" /></button>
        <button className={`key-control ${showKey ? "is-active" : ""}`} onClick={() => setShowKey((value) => !value)} aria-expanded={showKey} aria-controls="map-key">Key <ChevronDown size={13} aria-hidden="true" className="disclosure-chevron" /></button>
      </div>
    </div>
    <div className="globe-canvas" ref={canvasRef}>
      <RendererBoundary fallback={<GlobeFallback events={events} selectedId={selectedId} onSelect={onSelect} />}>
        <GlobeRenderer events={events} selectedId={selectedId} onSelect={onSelect} view={view} frame={size} onViewChange={changeView} onFocusPoint={focusPoint} onReset={reset} />
      </RendererBoundary>
      {events.length === 0 && <p className="globe-empty" role="status">No demo events match the current search or filter.</p>}
      <p id="globe-help" className="globe-instruction">Drag to rotate · scroll or pinch to zoom</p>
      <MapKey visible={showKey} />
    </div>
    <div className="globe-footer">
      <span>{visibleCount} of {events.length} demo events in view</span>
      <span>Zoom {view.zoom.toFixed(1)}× · fixture coordinates</span>
    </div>
  </section>;
}
