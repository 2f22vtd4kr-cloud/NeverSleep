"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { EventDetails } from "@/components/EventDetails";
import type { ActivityEvent } from "@/lib/demo-data";

export function EventRecordClient({ id }: { id: string }) {
  const [event, setEvent] = useState<ActivityEvent | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setEvent(null);
    setStatus("loading");
    void fetch(`/api/events/${encodeURIComponent(id)}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Event record unavailable");
        const payload = await response.json() as { event?: ActivityEvent };
        if (!payload.event) throw new Error("Event record unavailable");
        if (active) { setEvent(payload.event); setStatus("ready"); }
      })
      .catch(() => { if (active && !controller.signal.aborted) setStatus("unavailable"); });
    return () => { active = false; controller.abort(); };
  }, [id]);

  if (status === "loading") {
    return <main className="event-record-route"><p role="status">Loading event record…</p></main>;
  }
  if (status === "unavailable" || !event) {
    return <main className="event-record-route"><section className="detail-page-panel event-record-unavailable">
      <p role="status">This event is no longer available in the active record window.</p>
      <Link className="quick-look-link" href="/">Back to globe</Link>
    </section></main>;
  }
  return <main className="event-record-route"><EventDetails event={event} fullPage /></main>;
}
