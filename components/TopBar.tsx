"use client";

export function TopBar({ feedMode = "demo" }: { feedMode?: "live" | "demo" }) {
  return <header className="topbar" aria-label="Global activity">
    <div className="topbar-context">
      <span className="demo-badge"><span className="demo-indicator" aria-hidden="true" />{feedMode === "live" ? "Live accepted events" : "Illustrative demo"}</span>
      <span>Global economic activity</span>
    </div>
  </header>;
}
