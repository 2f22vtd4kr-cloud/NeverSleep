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
  [151.2,-33.87,.8],[144.96,-37.81,.65],[153.03,-27.47,.55],[174.76,-36.85,.5],[-3.7,40.4,.7],[14.42,50.08,.6],[16.37,48.2,.65],[9.19,45.46,.8],[-9.14,38.72,.6],
  [-71.06,42.36,.72],[-77.04,38.91,.72],[-80.19,25.76,.7],[-96.8,32.78,.72],[-95.37,29.76,.7],[-112.07,33.45,.65],[-117.16,32.72,.62],[-122.33,47.61,.7],[-123.12,49.28,.68],[-104.99,39.74,.65],[-79.38,43.65,.72],
  [-99.13,19.43,.82],[-103.35,20.67,.68],[-100.31,25.68,.68],[-70.65,-33.45,.65],[-74.08,4.61,.7],[-75.56,6.25,.62],[-66.9,10.48,.68],[-47.93,-15.78,.62],[-43.2,-22.91,.76],[-43.94,-19.92,.65],[-34.88,-8.05,.58],[-56.16,-34.9,.58],
  [-2.24,53.48,.72],[-1.9,52.49,.65],[4.9,52.37,.72],[6.96,50.94,.65],[8.68,50.11,.68],[11.58,48.14,.7],[9.19,45.46,.78],[7.26,43.7,.62],[21.01,52.23,.7],[12.57,55.68,.62],[10.75,59.91,.58],[18.06,59.33,.65],[24.94,60.17,.58],[26.1,44.43,.62],[23.32,42.7,.58],[29.92,31.2,.72],[34.78,32.08,.62],[35.21,31.77,.6],[28.05,-26.2,.65],[29.87,-1.94,.5],[38.76,8.98,.58],[39.28,-6.82,.6],[36.82,-1.29,.62],
  [32.86,39.93,.7],[27.14,38.42,.62],[29.0,41.01,.72],[44.79,41.72,.58],[44.51,40.18,.58],[49.87,40.41,.62],[51.42,35.69,.78],[44.37,33.31,.62],[46.72,24.69,.7],[58.38,23.59,.62],[67.01,24.86,.72],[73.05,33.69,.62],[69.35,30.2,.6],[72.57,23.02,.72],[73.86,18.52,.68],[80.27,13.08,.65],[79.86,6.93,.62],[90.41,23.81,.68],[85.32,27.72,.62],[96.2,16.87,.58],[105.83,21.03,.65],[106.63,10.82,.6],[120.98,14.6,.7],[123.89,10.31,.58],[110.36,-7.8,.68],[112.75,-7.25,.62],[115.22,-8.65,.56],[117.27,31.23,.65],[114.06,22.55,.82],[113.26,23.13,.72],[121.47,25.03,.7],[126.63,45.75,.62],[129.07,35.18,.7],[130.4,33.59,.58],[141.35,43.06,.6],[135.5,34.69,.72],[139.65,35.68,.9],[127.02,37.56,.78],[121.56,25.03,.68],[151.21,-33.87,.8],[153.03,-27.47,.55],[144.96,-37.81,.65],[174.76,-41.29,.48]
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
    // One crisp white point per city. Event markers remain the only coloured,
    // multi-ring marks; metropolitan scale is communicated only by dot size.
    return CITIES.flatMap(([longitude, latitude, intensity], index) => {
      if (geoDistance([longitude, latitude], [view.longitude, view.latitude]) > Math.PI / 2) return [];
      const night = nightLightIntensity(now, latitude, longitude);
      if (night === 0) return [];
      const point = projection([longitude, latitude]);
      if (!point) return [];
      return [{
        x: point[0], y: point[1], intensity: night,
        radius: 0.7 + intensity * 1.05,
        key: `${index}`,
      }];
    });
  }, [center.x, center.y, radius, view.latitude, view.longitude, now]);

  return <svg className="globe-land-svg" viewBox={`0 0 ${frame.width} ${frame.height}`} width={frame.width} height={frame.height} aria-hidden="true">
    <defs><clipPath id={clipId}><circle cx={center.x} cy={center.y} r={radius} /></clipPath></defs>
    <g clipPath={`url(#${clipId})`}>
      <path d={path} className="globe-land-side" transform="translate(0 3)" />
      <path d={path} className="globe-land-face" />
      <g className="night-city-lights">{cityLights.map((city) => <circle key={city.key} className="city-light-dot" cx={city.x} cy={city.y} r={city.radius} style={{ opacity: city.intensity } as CSSProperties} />)}</g>
    </g>
  </svg>;
}
