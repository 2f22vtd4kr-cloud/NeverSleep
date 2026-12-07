"use client";

import { useId, useMemo } from "react";
import { geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world from "visionscarto-world-atlas/world/110m.json";
import { frameCenter, globeRadius, type GlobeFrame, type GlobeView } from "@/lib/globe-geometry";

const topology = world as unknown as { objects: { land: never } };
const land = feature(world as never, topology.objects.land) as never;

/** One continuous Natural Earth land silhouette, projected with the same orthographic view as the markers. */
export function GlobeLandSurface({ view, frame }: { view: GlobeView; frame: GlobeFrame }) {
  const clipId = useId().replace(/:/g, "");
  const path = useMemo(() => {
    const center = frameCenter(frame);
    const projection = geoOrthographic()
      .translate([center.x, center.y])
      .scale(globeRadius(view, frame))
      .rotate([-view.longitude, -view.latitude, 0])
      .clipAngle(90);
    return geoPath(projection)(land) ?? "";
  }, [view, frame]);

  const center = frameCenter(frame);
  const radius = globeRadius(view, frame);
  return <svg className="globe-land-svg" viewBox={`0 0 ${frame.width} ${frame.height}`} width={frame.width} height={frame.height} aria-hidden="true">
    <defs><clipPath id={clipId}><circle cx={center.x} cy={center.y} r={radius} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      <path d={path} className="globe-land-side" transform="translate(0 3)" />
      <path d={path} className="globe-land-face" />
    </g>
  </svg>;
}
