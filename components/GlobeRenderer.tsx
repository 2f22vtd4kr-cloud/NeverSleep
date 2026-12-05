"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { geoContains, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import countriesTopology from "visionscarto-world-atlas/world/110m.json";
import type { ActivityEvent } from "@/lib/demo-data";
import { formatCategory } from "@/lib/event-format";
import {
  ROTATION_STEP, ZOOM_STEP, clusterItems, dragDegreesPerPixel, globeRadius, rotateView, zoomView, type GlobeFrame, type GlobeView,
} from "@/lib/globe-geometry";
import { GlobeMarker } from "./GlobeMarker";

const topology = countriesTopology as unknown as Topology<{ countries: GeometryCollection; land: GeometryCollection }>;
const LAND = feature(topology, topology.objects.land);
const BORDERS = mesh(topology, topology.objects.countries, (a, b) => a !== b);
const GRATICULE = geoGraticule10();
const SPHERE = { type: "Sphere" } as const;

// A restrained dotted cartography: points are generated once and projected with the same
// orthographic view as event markers. No image downloads, WebGL context, or solar shader.
const DOTS = (() => {
  const ocean: [number, number][] = [];
  const land: [number, number][] = [];
  for (let latitude = -88; latitude <= 88; latitude += 3.5) {
    for (let longitude = -180; longitude < 180; longitude += 3.5) {
      (geoContains(LAND, [longitude, latitude]) ? land : ocean).push([longitude, latitude]);
    }
  }
  return { ocean, land };
})();

// An explicitly illustrative cross-border route, not a claim about a real transaction.
const ROUTE = (() => {
  const interpolate = geoInterpolate([24, -29], [13.405, 52.52]);
  const coordinates: [number, number][] = Array.from({ length: 65 }, (_, index) => interpolate(index / 64) as [number, number]);
  return { type: "LineString", coordinates } as const;
})();

export interface GlobeRendererProps {
  events: ActivityEvent[];
  selectedId: string | null;
  onSelect: (event: ActivityEvent) => void;
  view: GlobeView;
  frame: GlobeFrame;
  onViewChange: (update: (view: GlobeView) => GlobeView) => void;
  onFocusPoint: (latitude: number, longitude: number, zoomFactor: number) => void;
  onReset: () => void;
}

export default function GlobeRenderer({ events, selectedId, onSelect, view, frame, onViewChange, onFocusPoint, onReset }: GlobeRendererProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const seenIds = useRef(new Set(events.map((event) => event.id)));
  const [arrivingIds, setArrivingIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    const current = new Set(events.map((event) => event.id));
    const added = [...current].filter((id) => !seenIds.current.has(id));
    current.forEach((id) => seenIds.current.add(id));
    if (added.length) setArrivingIds(new Set(added));
  }, [events]);

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistance = useRef<number | null>(null);
  const projection = useMemo(() => geoOrthographic()
    .scale(globeRadius(view, frame)).translate([frame.width / 2, frame.height / 2])
    .rotate([-view.longitude, -view.latitude]).clipAngle(90), [view, frame]);
  const path = useMemo(() => geoPath(projection), [projection]);
  const layers = useMemo(() => ({
    sphere: path(SPHERE) ?? "",
    graticule: path(GRATICULE) ?? "",
    borders: path(BORDERS) ?? "",
    oceanDots: path.pointRadius(0.82)({ type: "MultiPoint", coordinates: DOTS.ocean }) ?? "",
    landDots: path.pointRadius(1.12)({ type: "MultiPoint", coordinates: DOTS.land }) ?? "",
    route: path(ROUTE) ?? "",
  }), [path]);
  const clusters = useMemo(() => clusterItems(events, view, { frame, standalone: new Set(selectedId ? [selectedId] : []) })
    .sort((a, b) => Number(a.items[0].id === selectedId) - Number(b.items[0].id === selectedId)), [events, view, frame, selectedId]);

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
      if (pinchDistance.current) onViewChange((current) => zoomView(current, distance / pinchDistance.current!));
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

  const southAfrica = projection([24, -29]);
  const germany = projection([13.405, 52.52]);

  return <div className="globe-scene">
    <svg ref={svgRef} viewBox={`0 0 ${frame.width} ${frame.height}`} width={frame.width} height={frame.height} className="globe-svg" tabIndex={0} role="group"
      aria-label="Interactive dotted globe of demo events. Arrow keys rotate, plus and minus zoom, 0 resets. Tab to reach markers." aria-describedby="globe-help"
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endPointer} onPointerCancel={endPointer} onKeyDown={onKeyDown}>
      <path d={layers.sphere} className="earth-disc" />
      <path d={layers.oceanDots} className="globe-ocean-dots" />
      <path d={layers.landDots} className="globe-land-dots" />
      <path d={layers.graticule} className="graticule" />
      <path d={layers.borders} className="country-border" />
      {southAfrica && germany && <g className="investment-route" aria-label="Illustrative investment route from South Africa to Germany">
        <path d={layers.route} className="route-line" />
        <circle cx={southAfrica[0]} cy={southAfrica[1]} r="3.1" className="route-origin" />
        <circle cx={germany[0]} cy={germany[1]} r="3.1" className="route-destination" />
      </g>}
      <path d={layers.sphere} className="earth-outline" />
      {clusters.map((cluster) => {
        if (cluster.items.length > 1) {
          const label = `${cluster.items.length} demo events near ${cluster.items.map((item) => item.location).join(", ")}. Zoom in`;
          const focus = () => onFocusPoint(cluster.latitude, cluster.longitude, ZOOM_STEP * ZOOM_STEP);
          return <g key={cluster.key} className="map-marker map-cluster" role="button" tabIndex={0} aria-label={label}
            onClick={focus} onKeyDown={(keyEvent) => activate(keyEvent, focus)} transform={`translate(${cluster.x} ${cluster.y})`}>
            <title>{label}</title><circle r="14" className="marker-hit" /><circle r="9.5" className="cluster-disc" />
            <text className="cluster-count" dy="3.6">{cluster.items.length}</text>
          </g>;
        }
        const event = cluster.items[0];
        const selected = event.id === selectedId;
        const label = `${event.company}, ${formatCategory(event.category)}, ${event.location}${selected ? " (selected)" : ""}`;
        return <g key={cluster.key} className={`map-marker ${arrivingIds.has(event.id) ? "marker-arrival" : ""}`} role="button" tabIndex={0} aria-label={label} aria-pressed={selected}
          onClick={() => onSelect(event)} onKeyDown={(keyEvent) => activate(keyEvent, () => onSelect(event))}
          onAnimationEnd={() => setArrivingIds((current) => { const next = new Set(current); next.delete(event.id); return next; })}
          transform={`translate(${cluster.x} ${cluster.y})`}>
          <title>{`${event.company} · ${event.location}`}</title><circle r="13" className="marker-hit" />
          <GlobeMarker category={event.category} selected={selected} />
        </g>;
      })}
    </svg>
  </div>;
}