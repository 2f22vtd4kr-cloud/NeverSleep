"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { GlobePanel } from "@/components/GlobePanel";
import { EventRow } from "@/components/EventRow";
import { DEMO_EVENTS, type ActivityEvent } from "@/lib/demo-data";

export function EventAnimationLab() {
  const [events, setEvents] = useState<ActivityEvent[]>(DEMO_EVENTS);
  const [freshIds, setFreshIds] = useState<string[]>([]);
  const [selected, setSelected] = useState<ActivityEvent | null>(null);
  const [lastTriggered, setLastTriggered] = useState<string>("No event simulated yet");

  const simulate = useCallback((kind: "blue" | "green") => {
    const now = new Date();
    const id = `motion-lab-${kind}-${now.getTime()}`;
    const base = kind === "green" ? DEMO_EVENTS[0] : DEMO_EVENTS[2];
    const event: ActivityEvent = kind === "green" ? {
      ...base,
      id,
      isDemo: true,
      category: "funding",
      title: "Priority funding event detected",
      company: "Northstar AI",
      location: "San Francisco, US",
      value: "$120M",
      summary: "A simulated major financial event to exercise the green one-shot arrival response.",
      insight: "Developer motion test fixture only.",
      latitude: -8,
      longitude: 18,
      firstSeenAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + 60_000).toISOString(),
    } : {
      ...base,
      id,
      isDemo: true,
      category: "deal",
      title: "New commercial agreement detected",
      company: "VoltGrid",
      location: "Singapore",
      value: "$24M",
      summary: "A simulated standard business event to exercise the blue one-shot arrival response.",
      insight: "Developer motion test fixture only.",
      latitude: 31,
      longitude: -2,
      firstSeenAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + 60_000).toISOString(),
    };
    setEvents((current) => [event, ...current.filter((item) => item.id !== id)].slice(0, 10));
    setFreshIds([id]);
    setLastTriggered(`${kind === "green" ? "Green priority financial" : "Blue standard business"} event · ${now.toLocaleTimeString()}`);
    setSelected(null);
  }, []);

  useEffect(() => {
    if (!freshIds.length) return;
    const timeout = window.setTimeout(() => setFreshIds([]), 5_000);
    return () => window.clearTimeout(timeout);
  }, [freshIds]);

  return <main className="app-shell event-motion-lab">
    <header className="topbar"><div className="topbar-context"><span className="demo-badge">DEVELOPER MOTION LAB</span><span>Production arrival components · simulated records only</span></div></header>
    <div className="workspace event-lab-workspace">
      <section className="main-stage event-lab-stage" aria-label="Event arrival animation test">
        <div className="event-lab-heading">
          <div><span className="section-kicker">NEVERSLEEP · INTERNAL TEST SURFACE</span><h1>Event arrival lab</h1><p>Trigger the same event-arrival components used by the activity feed and globe. Nothing here is sent to the live research store.</p></div>
          <div className="event-lab-actions">
            <motion.button type="button" className="event-lab-trigger event-lab-blue" whileTap={{ scale: 0.97 }} onClick={() => simulate("blue")}>Simulate blue event</motion.button>
            <motion.button type="button" className="event-lab-trigger event-lab-green" whileTap={{ scale: 0.97 }} onClick={() => simulate("green")}>Simulate green event</motion.button>
          </div>
          <p className="event-lab-status" aria-live="polite">{lastTriggered}</p>
        </div>
        <GlobePanel events={events} demoMode selectedId={selected?.id ?? null} onSelect={setSelected} onOpenFeed={() => document.getElementById("event-lab-feed")?.scrollIntoView({ behavior: "smooth" })} feedOpen={false} newEventIds={freshIds} />
        <section id="event-lab-feed" className="feed-panel event-lab-feed" aria-label="Simulated event feed">
          <div className="feed-heading"><div><div className="section-kicker">SIMULATED ONLY · NOT LIVE</div><h2>Arrival preview</h2></div><span className="feed-count">{events.length} events</span></div>
          <div className="event-list"><ul className="event-items">{events.map((event) => <li key={event.id}><EventRow event={event} selected={selected?.id === event.id} onSelect={setSelected} freshRank={freshIds.includes(event.id) ? 1 : undefined} /></li>)}</ul></div>
        </section>
      </section>
    </div>
  </main>;
}
