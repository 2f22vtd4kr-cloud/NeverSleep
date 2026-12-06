export function StageFooter({ feedMode = "demo" }: { feedMode?: "live" | "demo" }) {
  return <div className="stage-footnote"><span>Never Sleep</span><span>{feedMode === "live" ? "Globe and feed show the same accepted pipeline events" : "Illustrative events only · no live records are available"}</span></div>;
}
