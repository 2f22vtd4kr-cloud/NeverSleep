"use client";

import { Menu } from "lucide-react";

export function TopBar() {
  return <header className="topbar" aria-label="Global activity">
    <div className="topbar-context"><span className="demo-badge"><span className="demo-indicator" aria-hidden="true" />Static demo</span><span>Global economic activity</span></div>
  </header>;
}
