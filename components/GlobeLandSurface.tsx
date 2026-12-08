"use client";

import { useEffect, useId, useMemo, useState, type CSSProperties } from "react";
import { geoDistance, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world from "visionscarto-world-atlas/world/110m.json";
import { frameCenter, globeRadius, type GlobeFrame, type GlobeView } from "@/lib/globe-geometry";
import { nightLightIntensity } from "@/lib/solar-time";

const topology = world as unknown as { objects: { land: never } };
const land = feature(world as never, topology.objects.land) as never;

const CITIES: [number, number, number][] = [
  [-74,40.7,1],[-118.2,34.1,.8],[-122.4,37.8,.65],[-99.1,19.4,.8],[-87.6,41.9,.7],[-79.4,43.7,.7],[-46.6,-23.55,.9],[-58.38,-34.6,.7],[-70.67,-33.45,.6],[-77.04,-12.05,.6],
  [-0.1,51.5,1],[2.35,48.86,.95],[13.4,52.5,.8],[28.98,41,.9],[37.62,55.75,1],[30.52,50.45,.85],[31.24,30.04,.8],[3.38,6.52,.7],[55.27,25.2,.8],[18.42,-33.9,.7],
  [4.9,52.37,.7],[12.5,41.9,.75],[23.73,37.98,.7],[19.04,47.5,.65],[24.94,60.17,.6],[36.82,-1.29,.6],[28.04,-26.2,.7],[32.58,0.35,.55],[13.23,-8.84,.55],
  [72.88,19.07,1],[77.2,28.6,.9],[88.36,22.57,.7],[67.01,24.86,.7],[74.35,31.55,.6],[51.39,35.69,.85],[46.67,24.71,.8],[39.2,21.5,.7],[116.4,39.9,.95],[121.47,31.23,1],
  [139.69,35.68,1],[135.5,34.7,.85],[126.98,37.56,.8],[100.5,13.75,.75],[103.82,1.35,.85],[106.85,-6.2,.8],[114.17,22.3,.85],[121.56,25.03,.7],[105.85,21.03,.7],[77.59,12.97,.8],
  [151.2,-33.87,.8],[144.96,-37.81,.65],[153.03,-27.47,.55],[174.76,-36.85,.5],[-3.7,40.4,.7],[14.42,50.08,.6],[16.37,48.2,.65],[9.19,45.46,.8],[-9.14,38.72,.6]
];

export function GlobeLandSurface({ view, frame }: { view: GlobeView; frame: GlobeFrame }) {
  const clipId = useId().replace(/:/g, "");
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  const path = useMemo(() => {
    const center = frameCenter(frame);
    const projection = geoOrthographic().translate([center.x, center.y]).scale(globeRadius(view, frame))
      .rotate([-view.longitude, -view.latitude, 0]).clipAngle(90);
    return geoPath(projection)(land) ?? "";
  }, [view, frame]);

  const center = frameCenter(frame);
  const radius = globeRadius(view, frame);
  const cityLights = useMemo(() => {
    const projection = geoOrthographic().translate([center.x, center.y]).scale(radius)
      .rotate([-view.longitude, -view.latitude, 0]).clipAngle(90);
    // Each metro is rendered as a compact cluster rather than a lone pin.
    // The cluster stays geographically tight, with a bright urban core and
    // smaller surrounding districts. Every point uses its own local solar night.
    const districtOffsets = [
      [0, 0, 1],
      [0.72, 0.28, 0.48],
      [-0.58, 0.62, 0.36],
      [0.34, -0.86, 0.32],
      [-0.92, -0.38, 0.26],
    ] as const;
    return CITIES.flatMap(([longitude, latitude, intensity], index) =>
      districtOffsets.flatMap(([dx, dy, strength], district) => {
        const angle = index * 2.399963229728653;
        const localLongitude = longitude + dx * Math.cos(angle) - dy * Math.sin(angle);
        const localLatitude = Math.max(-85, Math.min(85, latitude + dx * Math.sin(angle) + dy * Math.cos(angle)));
        if (geoDistance([localLongitude, localLatitude], [view.longitude, view.latitude]) > Math.PI / 2) return [];
        if (nightLightIntensity(now, localLatitude, localLongitude) === 0) return [];
        const point = projection([localLongitude, localLatitude]);
        if (!point) return [];
        const brightness = intensity * strength;
        return [{
          x: point[0], y: point[1], intensity: brightness,
          radius: district === 0 ? 2.15 + intensity * 1.35 : 1.35 + brightness * 0.85,
          key: `${index}-${district}`,
        }];
      }),
    );
  }, [center.x, center.y, radius, view.latitude, view.longitude, now]);

  return <svg className="globe-land-svg" viewBox={`0 0 ${frame.width} ${frame.height}`} width={frame.width} height={frame.height} aria-hidden="true">
    <defs><clipPath id={clipId}><circle cx={center.x} cy={center.y} r={radius} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      <path d={path} className="globe-land-side" transform="translate(0 3)" />
      <path d={path} className="globe-land-face" />
      <g className="night-city-lights">{cityLights.map((city) => <g key={city.key} className="city-light" data-local-night={city.intensity > 0 ? "true" : "false"} transform={`translate(${city.x} ${city.y})`} style={{ opacity: city.intensity } as CSSProperties}><circle className="city-light-glow" r={city.radius * 3.2} /><circle className="city-light-halo" r={city.radius * 1.65} /><circle className="city-light-core" r={Math.max(0.8, city.radius * 0.42)} /></g>)}</g>
    </g>
  </svg>;
}
