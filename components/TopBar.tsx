import Link from "next/link";
import { Menu } from "lucide-react";

interface TopBarProps {
  /** Opens the activity feed drawer (the toggle is only shown on narrow viewports). */
  onOpenFeed: () => void;
}

export function TopBar({ onOpenFeed }: TopBarProps) {
  return <header className="topbar">
    <Link className="wordmark" href="/" aria-label="Never Sleep home"><span className="wordmark-symbol">N</span><span>never sleep</span></Link>
    <div className="topbar-context"><span className="demo-indicator" />STATIC DEMO <span className="topbar-divider">/</span> GLOBAL ECONOMIC ACTIVITY</div>
    <button className="mobile-feed-toggle" onClick={onOpenFeed} aria-label="Open activity feed"><Menu size={17} /><span>Activity</span></button>
    <div className="topbar-date">PROTOTYPE <span>·</span> 01</div>
  </header>;
}
