"use client";

import { useId, useMemo, type CSSProperties } from "react";
import { geoDistance, geoOrthographic, geoPath } from "d3-geo";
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
  const cityLights = useMemo(() => {
    const cities: [number, number, number][] = [
      [ -74.0,40.7,1.0],[-118.2,34.1,.75],[-99.1,19.4,.7],[-0.1,51.5,1.0],[2.35,48.86,.9],[13.4,52.5,.8],[28.98,41.0,.9],[37.62,55.75,1.0],[30.52,50.45,.8],[31.24,30.04,.8],[3.38,6.52,.7],[55.27,25.2,.8],[72.88,19.07,1.0],[77.2,28.6,.8],[116.4,39.9,.9],[121.47,31.23,1.0],[139.69,35.68,1.0],[126.98,37.56,.8],[100.5,13.75,.7],[103.82,1.35,.8],[151.2,-33.87,.8],[144.96,-37.81,.6],[-46.63,-23.55,.9],[-58.38,-34.6,.7],[-70.67,-33.45,.6]
    ];
    const projection = geoOrthographic().translate([center.x, center.y]).scale(radius).rotate([-view.longitude, -view.latitude, 0]).clipAngle(90);
    return cities.flatMap(([longitude,latitude,intensity],index) => {
      if (geoDistance([longitude,latitude],[-view.longitude,-view.latitude]) > Math.PI/2) return [];
      const point = projection([longitude,latitude]);
      return point ? [{x:point[0],y:point[1],intensity,key:index}] : [];
    });
  }, [center.x, center.y, radius, view.latitude, view.longitude]);
  return <svg className="globe-land-svg" viewBox={`0 0 ${frame.width} ${frame.height}`} width={frame.width} height={frame.height} aria-hidden="true">
    <defs><clipPath id={clipId}><circle cx={center.x} cy={center.y} r={radius} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      <path d={path} className="globe-land-side" transform="translate(0 3)" />
      <path d={path} className="globe-land-face" />\n      <g className="night-city-lights">{cityLights.map((city) => <circle key={city.key} cx={city.x} cy={city.y} r={1.05 + city.intensity * .55} style={{ "--city-intensity": city.intensity } as CSSProperties} />)}</g>
    </g>
  </svg>;
}
