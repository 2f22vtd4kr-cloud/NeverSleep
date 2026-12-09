import { EventRecordClient } from "./event-record-client";

export const dynamic = "force-dynamic";

export default async function EventRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventRecordClient id={id} />;
}
