"use client";

import { useRef, useState } from "react";
import { ChevronDown, Compass, RotateCcw } from "lucide-react";
import type { ActivityEvent } from "@/lib/demo-data";
import {
  DEFAULT_ROTATION, DRAG_DEGREES_PER_PIXEL, GLOBE_CENTER, GLOBE_RADIUS, GRATICULE_LATITUDE_OFFSETS, GRATICULE_MERIDIAN_RADII,
  PLACEHOLDER_LAND_OUTLINES, ROTATION_STEP, latitudeEllipseRadius, polygonPath, project,
} from "@/lib/globe-geometry";
import { GlobeMarker } from "./GlobeMarker";
import { MapKey } from "./MapKey";

interface GlobePanelProps {
  events: ActivityEvent[];
  selectedId: string | null;
  onSelect: (event: ActivityEvent) => void;
}

/**
 * Prototype orthographic SVG globe. Owns only view state (rotation, key disclosure);
 * event selection is owned by the caller. Phase 4 replaces the renderer behind these props.
 */
export function GlobePanel({ events, selectedId, onSelect }: GlobePanelProps) {
  const [rotation, setRotation] = useState(DEFAULT_ROTATION);
  const [showKey, setShowKey] = useState(false);
  const dragX = useRef<number | null>(null);
  const markers = events.map((event) => ({ event, point: project(event.latitude, event.longitude, rotation) })).filter(({ point }) => point.visible);
  return <section className="globe-panel" aria-label="Global activity map">
    <div className="globe-toolbar">
      <div className="globe-toolbar-label"><Compass size={14} /><span>Global view</span><span className="toolbar-separator">/</span><span className="muted">Orthographic projection</span></div>
      <div className="globe-actions">
        <button className="text-control" onClick={() => setRotation((value) => value - ROTATION_STEP)} aria-label="Rotate globe west">← <span>West</span></button>
        <button className="text-control" onClick={() => setRotation((value) => value + ROTATION_STEP)} aria-label="Rotate globe east"><span>East</span> →</button>
        <button className="icon-control" onClick={() => setRotation(DEFAULT_ROTATION)} aria-label="Reset globe rotation"><RotateCcw size={14} /></button>
        <button className={`key-control ${showKey ? "is-active" : ""}`} onClick={() => setShowKey((value) => !value)} aria-expanded={showKey}>Key <ChevronDown size={13} /></button>
      </div>
    </div>
    <div className="globe-canvas">
      <svg viewBox="0 0 100 100" role="img" aria-label="Rotatable globe with demo business activity markers"
        onPointerDown={(event) => { dragX.current = event.clientX; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerMove={(event) => { if (dragX.current !== null) { const delta = event.clientX - dragX.current; if (Math.abs(delta) > 0) setRotation((value) => value - delta * DRAG_DEGREES_PER_PIXEL); dragX.current = event.clientX; } }}
        onPointerUp={() => { dragX.current = null; }} onPointerCancel={() => { dragX.current = null; }} className="globe-svg">
        <defs><clipPath id="earth-clip"><circle cx={GLOBE_CENTER} cy={GLOBE_CENTER} r={GLOBE_RADIUS} /></clipPath></defs>
        <circle cx={GLOBE_CENTER} cy={GLOBE_CENTER} r={GLOBE_RADIUS} className="earth-disc" />
        <g clipPath="url(#earth-clip)">
          {GRATICULE_LATITUDE_OFFSETS.map((y) => <ellipse key={`lat-${y}`} cx={GLOBE_CENTER} cy={GLOBE_CENTER} rx={GLOBE_RADIUS} ry={latitudeEllipseRadius(y)} className="graticule" />)}
          {GRATICULE_MERIDIAN_RADII.map((rx) => <ellipse key={rx} cx={GLOBE_CENTER} cy={GLOBE_CENTER} rx={rx} ry={GLOBE_RADIUS} className="graticule" />)}
          <path d="M7 50H93M50 7V93" className="equator" />
          {PLACEHOLDER_LAND_OUTLINES.map((points, index) => <path key={index} d={polygonPath(points, rotation)} className="land-shape" />)}
          {markers.map(({ event, point }) => <g key={event.id} onClick={() => onSelect(event)} className="map-marker" role="button" aria-label={`Select ${event.company}`} tabIndex={0}
            onKeyDown={(keyEvent) => { if (keyEvent.key === "Enter" || keyEvent.key === " ") onSelect(event); }}>
            <circle cx={point.x} cy={point.y} r="4.1" fill="transparent" /><GlobeMarker category={event.category} x={point.x} y={point.y} selected={selectedId === event.id} />
          </g>)}
        </g>
        <circle cx={GLOBE_CENTER} cy={GLOBE_CENTER} r={GLOBE_RADIUS} className="earth-outline" />
      </svg>
      <div className="globe-instruction">DRAG TO ROTATE</div>
      {showKey && <MapKey />}
    </div>
    <div className="globe-footer"><span>{markers.length} visible demo events</span><span>Marker positions use fixture coordinates</span></div>
  </section>;
}
