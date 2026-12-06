import { formatEventCount } from "@/lib/event-format";

/**
 * Count readouts for the current accepted live set or explicitly labelled illustrative fallback. Do not add metrics without an underlying data source.
 */

export function FeedCount({ count }: { count: number }) {
  return <div className="feed-count" aria-hidden="true">{formatEventCount(count)}</div>;
}

interface FeedSummaryProps {
  shownCount: number;
  totalCount: number;
  onReset: () => void;
  /** False when nothing is filtered, so Reset has no effect and is disabled. */
  canReset?: boolean;
  feedMode?: "live" | "demo";
}

/** The count is a polite live region so search/filter changes are announced without moving focus. */
export function FeedSummary({ shownCount, totalCount, onReset, canReset = true, feedMode = "demo" }: FeedSummaryProps) {
  return <div className="feed-bottom"><span role="status">Showing {shownCount} of {totalCount} {feedMode === "live" ? "accepted events" : "illustrative events"}</span>
    <button onClick={onReset} disabled={!canReset}>Reset</button></div>;
}
