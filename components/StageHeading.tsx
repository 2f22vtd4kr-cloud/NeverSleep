export function StageHeading({ feedMode = "demo" }: { feedMode?: "live" | "demo" }) {
  return <div className="stage-heading">
    <h1>Global activity</h1>
    <p>New capital movements and product signals, mapped as they are accepted by the research pipeline.</p>
    <div className="stage-note"><span className="demo-indicator" aria-hidden="true" />{feedMode === "live" ? "Connected to accepted event stream" : "Showing illustrative events · live store not connected"}</div>
  </div>;
}
