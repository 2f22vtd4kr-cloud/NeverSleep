import { formatEventCount } from "@/lib/event-format";

export function FeedCount({ count }: { count: number }) {
  return <div className="feed-count" aria-hidden="true">{formatEventCount(count)}</div>;
}

interface FeedSummaryProps {
  onReset: () => void;
  canReset?: boolean;
}

export function FeedSummary({ onReset, canReset = false }: FeedSummaryProps) {
  if (!canReset) return null;
  return <div className="feed-bottom">
    <button onClick={onReset}>Reset filters</button>
  </div>;
}
