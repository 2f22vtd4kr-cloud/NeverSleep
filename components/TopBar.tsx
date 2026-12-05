"use client";

import { useEffect, useState, type Ref } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu } from "lucide-react";

const BRAND_MARK_INTERVAL_MS = 5 * 60_000;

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
  const [showWordmark, setShowWordmark] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => setShowWordmark((current) => !current), BRAND_MARK_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, []);

  return <header className="topbar" inert={inert}>
    <Link className="wordmark" href="/" aria-label="Never Sleep home">
      <span className={`wordmark-visual ${showWordmark ? "is-wordmark" : "is-mark"}`} key={showWordmark ? "wordmark" : "mark"}>
        {showWordmark
          ? <Image className="wordmark-image" src="/neversleep-wordmark.svg" alt="" width={100} height={40} priority />
          : <Image className="wordmark-image wordmark-image-mark" src="/neversleep-globe-mark.jpeg" alt="" width={40} height={40} priority />}
      </span>
      <span className="sr-only">Never Sleep</span>
    </Link>
    <div className="topbar-context"><span className="demo-badge"><span className="demo-indicator" aria-hidden="true" />Static demo</span><span>Global economic activity</span></div>
    <button ref={toggleRef} className="mobile-feed-toggle" onClick={onOpenFeed} aria-expanded={feedOpen} aria-controls="activity-feed">
      <Menu size={16} aria-hidden="true" /><span>Activity</span></button>
  </header>;
}
