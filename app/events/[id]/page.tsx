import { notFound } from "next/navigation";
import { EventDetails } from "@/components/EventDetails";
import { DEMO_EVENTS } from "@/lib/demo-data";

export const dynamicParams = false;

export function generateStaticParams() {
  return DEMO_EVENTS.map(({ id }) => ({ id }));
}

export default async function EventRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = DEMO_EVENTS.find((item) => item.id === id);
  if (!event) notFound();

  return <main className="event-record-route"><EventDetails event={event} fullPage /></main>;
}
