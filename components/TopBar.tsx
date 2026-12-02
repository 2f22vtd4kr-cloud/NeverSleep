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
    <Link className="wordmark" href="/"><span className="wordmark-symbol" aria-hidden="true">N</span><span>never sleep</span></Link>
    <div className="topbar-context"><span className="demo-indicator" aria-hidden="true" />STATIC DEMO <span className="topbar-divider" aria-hidden="true">/</span> GLOBAL ECONOMIC ACTIVITY</div>
    <button ref={toggleRef} className="mobile-feed-toggle" onClick={onOpenFeed} aria-expanded={feedOpen} aria-controls="activity-feed">
      <Menu size={17} aria-hidden="true" /><span>Activity</span></button>
    <div className="topbar-date">PROTOTYPE <span aria-hidden="true">·</span> 01</div>
  </header>;
}
