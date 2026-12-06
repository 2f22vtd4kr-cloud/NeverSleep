"use client";

import { useEffect, useRef } from "react";
import { dotGrid } from "@/lib/globe-dots";
import type { SolarPhase } from "@/lib/solar-time";
import { frameCenter, globeRadius, viewBasis, type GlobeFrame, type GlobeView } from "@/lib/globe-geometry";

const MAX_PIXEL_RATIO = 2;
const DEPTH_BANDS = [0.55, 0.25, 0] as const;
const LAND_ALPHA = [1, 0.9, 0.72] as const;

interface DotGlobeCanvasProps {
  view: GlobeView;
  frame: GlobeFrame;
  solarPhase: SolarPhase;
}

/** Connected light-grey continent surfaces with restrained extrusion; markers remain in the SVG layer. */
export function DotGlobeCanvas({ view, frame, solarPhase }: DotGlobeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    const pixelWidth = Math.round(frame.width * ratio);
    const pixelHeight = Math.round(frame.height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, frame.width, frame.height);

    const styles = getComputedStyle(canvas);
    const radius = globeRadius(view, frame);
    const center = frameCenter(frame);
    const grid = dotGrid(1.5);
    const { east, north, out } = viewBasis(view);
    const spacing = radius * Math.PI / 180;
    // Overlap neighbouring land cells so continents read as connected surfaces,
    // not a pointillist field. Depth is carried by shading and extrusion instead
    // of shrinking every cell toward the limb.
    const landRadius = Math.max(2.2, spacing * 1.06);
    const extrusion = Math.max(2, Math.min(4, spacing * 0.8));
    const landPaths = DEPTH_BANDS.map(() => new Path2D());
    const sidePaths = DEPTH_BANDS.map(() => new Path2D());
    const { positions, land, count } = grid;

    for (let i = 0; i < count; i++) {
      if (!land[i]) continue;
      const px = positions[i * 3], py = positions[i * 3 + 1], pz = positions[i * 3 + 2];
      const depth = px * out[0] + py * out[1] + pz * out[2];
      if (depth <= 0) continue;
      const x = center.x + radius * (px * east[0] + py * east[1] + pz * east[2]);
      const y = center.y - radius * (px * north[0] + py * north[1] + pz * north[2]);
      if (x < -landRadius || y < -landRadius || x > frame.width + landRadius || y > frame.height + landRadius) continue;
      const band = depth > DEPTH_BANDS[0] ? 0 : depth > DEPTH_BANDS[1] ? 1 : 2;
      const r = landRadius * (0.92 + 0.08 * depth);
      landPaths[band].moveTo(x + r, y);
      landPaths[band].arc(x, y, r, 0, Math.PI * 2);
      sidePaths[band].moveTo(x + r, y + extrusion);
      sidePaths[band].arc(x, y + extrusion, r, 0, Math.PI * 2);
    }

    context.save();
    context.beginPath();
    context.arc(center.x, center.y, radius, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = styles.getPropertyValue("--globe-land-side").trim() || "#929ca5";
    sidePaths.forEach((path, band) => { context.globalAlpha = LAND_ALPHA[band]; context.fill(path); });
    context.fillStyle = styles.getPropertyValue("--globe-land").trim() || "#c7cdd2";
    landPaths.forEach((path, band) => { context.globalAlpha = LAND_ALPHA[band]; context.fill(path); });
    context.globalAlpha = 1;
    context.restore();
  }, [view, frame, solarPhase]);

  return <canvas ref={canvasRef} className="globe-dots" aria-hidden="true" />;
}
