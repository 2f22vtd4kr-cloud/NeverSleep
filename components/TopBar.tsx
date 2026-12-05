import Link from "next/link";
import type { Ref } from "react";
import { Menu } from "lucide-react";

interface TopBarProps {
  /** Opens the activity feed drawer (the toggle is only shown on narrow viewports). */
  onOpenFeed: () => void;
  /** Whether the feed drawer is open; exposed to assistive technology on the toggle. */
  feedOpen?: boolean;
  /** Lets the page return focus to the toggle when the drawer closes. */
  toggleRef?: Ref<HTMLButtonElement>;
  /** Set while a modal overlay (drawer or detail sheet) is open on compact layouts. */
  inert?: boolean;
}

export function TopBar({ onOpenFeed, feedOpen = false, toggleRef, inert = false }: TopBarProps) {
  return <header className="topbar" inert={inert}>
    <Link className="wordmark" href="/">
      <svg className="wordmark-symbol" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" /><circle cx="13" cy="7" r="3" className="wordmark-eye" /></svg>
      <span>never sleep</span>
    </Link>
    <div className="topbar-context"><span className="demo-badge"><span className="demo-indicator" aria-hidden="true" />Static demo</span><span>Global economic activity</span></div>
    <button ref={toggleRef} className="mobile-feed-toggle" onClick={onOpenFeed} aria-expanded={feedOpen} aria-controls="activity-feed">
      <Menu size={16} aria-hidden="true" /><span>Activity</span></button>
  </header>;
}
