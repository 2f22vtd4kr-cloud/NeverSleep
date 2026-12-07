"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { ActivityEvent } from "@/lib/demo-data";
import { formatCategory } from "@/lib/event-format";
import {
  ROTATION_STEP, ZOOM_STEP, clusterItems, dragDegreesPerPixel, frameCenter, globeRadius, rotateView, zoomView, type GlobeFrame, type GlobeView,
} from "@/lib/globe-geometry";
import { DotGlobeCanvas } from "./DotGlobeCanvas";
import { GlobeMarker } from "./GlobeMarker";
import { GlobeRoutes } from "./GlobeRoutes";
import { GlassLayer } from "@/components/liquid-glass/glass-layer";
import type { SolarPhase } from "@/lib/solar-time";

export interface GlobeRendererProps {
  events: ActivityEvent[];
  demoMode?: boolean;
  selectedId: string | null;
  onSelect: (event: ActivityEvent) => void;
  view: GlobeView;
  /** Measured pixel size of the canvas and the globe's place in it; the SVG viewBox matches it so markers keep a constant screen size. */
  frame: GlobeFrame;
  onViewChange: (update: (view: GlobeView) => GlobeView) => void;
  /** Called when a cluster is activated: centre on it and zoom in. */
  onFocusPoint: (latitude: number, longitude: number, zoomFactor: number) => void;
  onReset: () => void;
  /** Whether capital routes replay on their own. */
  routesPlaying: boolean;
  /** False under reduced motion. */
  animate: boolean;
  newEventIds?: string[];
  solarPhase?: SolarPhase;
}

/**
 * Orthographic dot globe. A 2D canvas draws the land and ocean dots; an SVG layer of the same size carries the
 * capital routes, category markers and screen-space clusters, and owns pointer and keyboard input.
 * Renders only; view state is owned by `GlobePanel`. Loaded lazily so the land mask stays out of the main bundle.
 */
export default function GlobeRenderer({ events, demoMode = true, selectedId, onSelect, view, frame, onViewChange, onFocusPoint, onReset, routesPlaying, animate, newEventIds = [], solarPhase = "day" }: GlobeRendererProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const glassRef = useRef<HTMLDivElement>(null);
  const [arrivingIds, setArrivingIds] = useState<Set<string>>(new Set());
  useEffect(() => { setArrivingIds(new Set(newEventIds)); }, [newEventIds]);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistance = useRef<number | null>(null);

  // The selected marker is never aggregated and is drawn last so it sits above neighbours.
  const demoEvents = demoMode;
  const clusters = useMemo(() => clusterItems(events, view, { frame, standalone: new Set(selectedId ? [selectedId] : []) })
    .sort((a, b) => Number(a.items[0].id === selectedId) - Number(b.items[0].id === selectedId)), [events, view, frame, selectedId]);

  // Wheel zoom needs a non-passive listener so the page does not scroll while zooming the map.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => { event.preventDefault(); onViewChange((current) => zoomView(current, Math.exp(-event.deltaY * 0.0015))); };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [onViewChange]);

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if ((event.target as Element).closest(".map-marker")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    pinchDistance.current = null;
  };
  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDistance.current) { const factor = distance / pinchDistance.current; onViewChange((current) => zoomView(current, factor)); }
      pinchDistance.current = distance;
      return;
    }
    const scale = dragDegreesPerPixel(frame);
    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    if (dx || dy) onViewChange((current) => rotateView(current, -dx * scale, dy * scale));
  };
  const endPointer = (event: PointerEvent<SVGSVGElement>) => { pointers.current.delete(event.pointerId); pinchDistance.current = null; };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.target !== event.currentTarget) return;
    const step = event.shiftKey ? ROTATION_STEP * 2 : ROTATION_STEP / 2;
    const actions: Record<string, () => void> = {
      ArrowLeft: () => onViewChange((current) => rotateView(current, -step, 0)),
      ArrowRight: () => onViewChange((current) => rotateView(current, step, 0)),
      ArrowUp: () => onViewChange((current) => rotateView(current, 0, step)),
      ArrowDown: () => onViewChange((current) => rotateView(current, 0, -step)),
      "+": () => onViewChange((current) => zoomView(current, ZOOM_STEP)),
      "=": () => onViewChange((current) => zoomView(current, ZOOM_STEP)),
      "-": () => onViewChange((current) => zoomView(current, 1 / ZOOM_STEP)),
      "0": onReset,
    };
    const action = actions[event.key];
    if (action) { event.preventDefault(); action(); }
  };

  const activate = (keyEvent: KeyboardEvent, run: () => void) => {
    if (keyEvent.key === "Enter" || keyEvent.key === " ") { keyEvent.preventDefault(); run(); }
  };

  const center = frameCenter(frame);
  const radius = globeRadius(view, frame);

  // Refresh the sphere's sampled lens after view or palette changes, never continuously.
  useEffect(() => {
    glassRef.current?.dispatchEvent(new Event("glass-measure"));
  }, [view.latitude, view.longitude, view.zoom, frame.width, frame.height, solarPhase]);
  const depthStyle = { "--depth-x": center.x + "px", "--depth-y": center.y + "px", "--depth-inner": radius * .78 + "px", "--depth-mid": radius * .91 + "px", "--depth-outer": radius * 1.08 + "px" } as React.CSSProperties;
  const oceanStyle = { left: center.x - radius, top: center.y - radius, width: radius * 2, height: radius * 2 } as React.CSSProperties;

  return <div className="globe-scene" style={depthStyle}>
    <div className="globe-ocean" style={oceanStyle} aria-hidden="true" />
    <DotGlobeCanvas view={view} frame={frame} solarPhase={solarPhase} />
    <div className="globe-depth-blur" aria-hidden="true" />
    <div ref={glassRef} className="globe-glass-reflection" data-glass-host="" data-glass-variant="deep" style={oceanStyle} aria-hidden="true">
      <GlassLayer
        material="clear"
        tint={0.12}
        blur={0.18}
        backdrop=".globe-scene"
        except=".globe-svg,.globe-toolbar,.globe-glass-reflection"
        swell={false}
        pull={false}
        optics={{
          bendMode: "bezel",
          bendDepth: 0.62,
          refraction: 1.38,
          dispersion: 0.045,
          zoom: 1.035,
          rimShine: 0.88,
          fresnel: 1.3,
          inner: 1.25,
          reflection: 1.4,
          caustic: 0.78,
          light: 0.9,
          borderColor: "#eff8ff",
          borderAlpha: 0.42,
          borderWidth: 1,
          outlineColor: "#091a31",
          outlineAlpha: 0.22,
          outlineWidth: 1,
          shadow: 0.14,
          shadowSoftness: 0.9,
          shadowOffset: 0.5,
          dark: {
            tintColor: "#263b5b",
            tint: 0.12,
            borderColor: "#d9eaff",
            borderAlpha: 0.34,
            outlineColor: "#061327",
            outlineAlpha: 0.3,
          },
        }}
      />
    </div>
    <svg ref={svgRef} viewBox={`0 0 ${frame.width} ${frame.height}`} width={frame.width} height={frame.height} className="globe-svg" tabIndex={0} role="group"
    aria-label={`Globe of ${demoEvents ? "illustrative demo" : "accepted pipeline"} events. Arrow keys rotate, plus and minus zoom, 0 resets. Tab to reach markers.`} aria-describedby="globe-help"
    onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endPointer} onPointerCancel={endPointer} onKeyDown={onKeyDown}>
    <GlobeRoutes events={events} selectedId={selectedId} view={view} frame={frame} playing={routesPlaying} animate={animate} />
    {clusters.map((cluster) => {
      if (cluster.items.length > 1) {
        const label = `${cluster.items.length} ${demoEvents ? "demo events" : "accepted events"} near ${cluster.items.map((item) => item.location).join(", ")}. Zoom in`;
        const focus = () => onFocusPoint(cluster.latitude, cluster.longitude, ZOOM_STEP * ZOOM_STEP);
        return <g key={cluster.key} className="map-marker map-cluster" role="button" tabIndex={0} aria-label={label}
          onClick={focus} onKeyDown={(keyEvent) => activate(keyEvent, focus)} transform={`translate(${cluster.x} ${cluster.y})`}>
          <title>{label}</title>
          <circle r="14" className="marker-hit" />
          <circle r="9.5" className="cluster-disc" />
          <text className="cluster-count" dy="4">{cluster.items.length}</text>
        </g>;
      }
      const event = cluster.items[0];
      const selected = event.id === selectedId;
      const label = `${event.company}, ${formatCategory(event.category)}, ${event.location}${selected ? " (selected)" : ""}`;
      return <g key={cluster.key} className={`map-marker ${arrivingIds.has(event.id) ? "marker-arrival" : ""}`} role="button" tabIndex={0} aria-label={label} aria-pressed={selected}
        onClick={() => onSelect(event)} onKeyDown={(keyEvent) => activate(keyEvent, () => onSelect(event))} onAnimationEnd={() => setArrivingIds((current) => { const next = new Set(current); next.delete(event.id); return next; })} transform={`translate(${cluster.x} ${cluster.y})`}>
        <title>{`${event.company} · ${event.location}`}</title>
        <circle r="13" className="marker-hit" />
        {arrivingIds.has(event.id) && <circle r="12" className="marker-arrival-halo" />}
        <GlobeMarker category={event.category} selected={selected} />
      </g>;
    })}
    </svg>
  </div>;
}
