"use client";

import { useEffect, useMemo, useState } from "react";
import type { ActivityEvent } from "@/lib/demo-data";
import { inViewport, type GlobeFrame, type GlobeView } from "@/lib/globe-geometry";
import { projectRoute, type ProjectedRoute } from "@/lib/globe-routes";

/** Time between replayed routes. Longer than one launch (see the route animations in globals.css) so only one arc travels at a time. */
export const ROUTE_REPLAY_INTERVAL_MS = 2600;

interface GlobeRoutesProps {
  events: ActivityEvent[];
  selectedId: string | null;
  view: GlobeView;
  frame: GlobeFrame;
  /** Replays the routes of the events in view one after another. Off when paused or under reduced motion. */
  playing: boolean;
  /** False under reduced motion: the selected route is drawn without a launch. */
  animate: boolean;
}

interface EventRoute extends ProjectedRoute {
  event: ActivityEvent;
}

/**
 * Capital routes drawn over the continuous land globe: an arc from where an event's capital comes from to where it lands.
 * The selected event keeps its route on screen with the source labelled. Decorative for assistive technology,
 * because the same path is stated in text under "Capital path" in the event details.
 */
export function GlobeRoutes({ events, selectedId, view, frame, playing, animate }: GlobeRoutesProps) {
  const [beat, setBeat] = useState(0);

  const routes = useMemo<EventRoute[]>(() => events.flatMap((event) => {
    if (!event.capitalOrigin) return [];
    const route = projectRoute(event.capitalOrigin, event, view, frame);
    return route.path ? [{ event, ...route }] : [];
  }), [events, view, frame]);

  const onScreen = (point: ProjectedRoute["origin"]) => point.visible && inViewport(point, frame);
  // A lifted arc can peek over the limb while both of its ends are on the far side. Replaying it would show a line from nowhere to nowhere.
  const anchored = routes.filter((route) => onScreen(route.origin) || onScreen(route.destination));
  const replayable = playing && anchored.length > 0;
  useEffect(() => {
    if (!replayable) return;
    const interval = window.setInterval(() => setBeat((current) => current + 1), ROUTE_REPLAY_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [replayable]);

  const selected = routes.find((route) => route.event.id === selectedId);
  const replayed = replayable ? anchored[beat % anchored.length] : undefined;

  return <g className="routes" aria-hidden="true">
    {selected && <g className="route route-selected">
      <path d={selected.path} className="route-track" />
      {animate && <path key={selected.event.id} d={selected.path} pathLength={1} className="route-pulse" />}
      {onScreen(selected.origin) && <>
        <circle cx={selected.origin.x} cy={selected.origin.y} r="4" className="route-origin" />
        <text x={selected.origin.x + (selected.origin.x < selected.destination.x ? -10 : 10)} y={selected.origin.y + 4}
          className={`route-label ${selected.origin.x < selected.destination.x ? "label-before" : ""}`}>{selected.event.capitalOrigin?.location}</text>
      </>}
    </g>}
    {replayed && <g key={`${replayed.event.id}-${beat}`} className="route route-replay">
      <path d={replayed.path} className="route-track" />
      <path d={replayed.path} pathLength={1} className="route-pulse" />
      {onScreen(replayed.origin) && <circle cx={replayed.origin.x} cy={replayed.origin.y} r="3" className="route-origin" />}
      {onScreen(replayed.destination) && <circle cx={replayed.destination.x} cy={replayed.destination.y} r="6" className="route-landing" />}
    </g>}
  </g>;
}
