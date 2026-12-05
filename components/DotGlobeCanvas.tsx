"use client";

import { useEffect, useRef } from "react";
import { chooseDotStep, dotGrid } from "@/lib/globe-dots";
import { frameCenter, globeRadius, viewBasis, type GlobeFrame, type GlobeView } from "@/lib/globe-geometry";

/** Backing-store scale cap: sharper than 2× costs fill time without a visible gain on small dots. */
const MAX_PIXEL_RATIO = 2;
/** Dots fade in three steps towards the limb. One fill per step keeps the draw to six batched paths. */
const DEPTH_BANDS = [0.55, 0.25, 0] as const;
const LAND_ALPHA = [0.9, 0.62, 0.36] as const;
const OCEAN_ALPHA = [0.2, 0.14, 0.08] as const;

interface DotGlobeCanvasProps {
  view: GlobeView;
  frame: GlobeFrame;
}

/**
 * The visual globe: a lattice of square dots, dark on land and faint on water, drawn on one 2D canvas.
 * It redraws only when the view or frame changes, so an idle globe costs nothing. Decorative; the SVG
 * layer above it carries every interactive and labelled element.
 */
export function DotGlobeCanvas({ view, frame }: DotGlobeCanvasProps) {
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

    context.globalAlpha = 1;
    context.fillStyle = styles.getPropertyValue("--globe-disc").trim() || "#fafafa";
    context.beginPath();
    context.arc(center.x, center.y, radius, 0, Math.PI * 2);
    context.fill();

    const grid = dotGrid(chooseDotStep(radius));
    const { east, north, out } = viewBasis(view);
    const spacing = radius * grid.step * (Math.PI / 180);
    const landSize = Math.min(3.4, Math.max(1.6, spacing * 0.3));
    const oceanSize = Math.min(1.8, Math.max(1, spacing * 0.15));
    const landPaths = DEPTH_BANDS.map(() => new Path2D());
    const oceanPaths = DEPTH_BANDS.map(() => new Path2D());
    const { positions, land, count } = grid;

    for (let i = 0; i < count; i++) {
      const px = positions[i * 3];
      const py = positions[i * 3 + 1];
      const pz = positions[i * 3 + 2];
      const depth = px * out[0] + py * out[1] + pz * out[2];
      if (depth <= 0) continue;
      const x = center.x + radius * (px * east[0] + py * east[1] + pz * east[2]);
      const y = center.y - radius * (px * north[0] + py * north[1] + pz * north[2]);
      if (x < -4 || y < -4 || x > frame.width + 4 || y > frame.height + 4) continue;
      const band = depth > DEPTH_BANDS[0] ? 0 : depth > DEPTH_BANDS[1] ? 1 : 2;
      const size = (land[i] ? landSize : oceanSize) * (0.55 + 0.45 * depth);
      (land[i] ? landPaths : oceanPaths)[band].rect(x - size / 2, y - size / 2, size, size);
    }

    context.fillStyle = styles.getPropertyValue("--globe-ocean").trim() || "#17181a";
    oceanPaths.forEach((path, band) => { context.globalAlpha = OCEAN_ALPHA[band]; context.fill(path); });
    context.fillStyle = styles.getPropertyValue("--globe-land").trim() || "#17181a";
    landPaths.forEach((path, band) => { context.globalAlpha = LAND_ALPHA[band]; context.fill(path); });
    context.globalAlpha = 1;
  }, [view, frame]);

  return <canvas ref={canvasRef} className="globe-dots" aria-hidden="true" />;
}
