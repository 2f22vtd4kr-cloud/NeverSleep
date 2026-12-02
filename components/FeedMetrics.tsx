import { formatEventCount } from "@/lib/event-format";

/**
 * Count readouts for the feed. These are real counts of the currently displayed
 * fixture set, not invented KPIs. Do not add metrics without an underlying data source.
 */

export function FeedCount({ count }: { count: number }) {
  return <div className="feed-count">{formatEventCount(count)} <span>EVENTS</span></div>;
}

interface FeedSummaryProps {
  shownCount: number;
  totalCount: number;
  onReset: () => void;
}

export function FeedSummary({ shownCount, totalCount, onReset }: FeedSummaryProps) {
  return <div className="feed-bottom"><span>Showing {shownCount} of {totalCount} sample events</span><button onClick={onReset}>Reset</button></div>;
}
