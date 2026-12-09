import { DEMO_EVENTS } from "@/lib/demo-data";
import { toActivityEvent } from "@/lib/event-adapter";
import { loadServerConfig } from "@/lib/server/config";
import { createEventRepository } from "@/lib/server/event-repository";
import { selectActiveEvents } from "@/lib/server/events-api";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Resolve one active, validated event record. Fixture pages are an explicit QA-only fallback when no store is configured. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const now = new Date();
  const config = loadServerConfig();
  if (!config.ok) return Response.json({ error: "configuration_invalid" }, { status: 503 });

  if (config.config.eventStoreDriver !== "none") {
    try {
      const read = await createEventRepository(config.config).listActive(now);
      if (read.status !== "available") return Response.json({ error: "event_store_unavailable" }, { status: 503 });
      const canonical = selectActiveEvents(read.records, now).events.find((event) => event.id === id);
      if (!canonical) return Response.json({ error: "event_not_found" }, { status: 404 });
      const adapted = toActivityEvent(canonical, now.getTime());
      if (!adapted.ok) return Response.json({ error: "event_not_found" }, { status: 404 });
      return Response.json({ event: adapted.event }, { headers: { "Cache-Control": "no-store" } });
    } catch {
      return Response.json({ error: "event_store_unavailable" }, { status: 503 });
    }
  }

  const fixture = DEMO_EVENTS.find((event) => event.id === id);
  if (fixture) return Response.json({ event: { ...fixture, isDemo: true } }, { headers: { "Cache-Control": "no-store" } });
  return Response.json({ error: "event_not_found" }, { status: 404 });
}
