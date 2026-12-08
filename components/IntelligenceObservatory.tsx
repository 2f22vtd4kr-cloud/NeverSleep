"use client";

import { motion, useReducedMotion } from "motion/react";

type WidgetId = "theme" | "deal" | "unusual" | "founder";
type Widget = { id: WidgetId; value: string; change: string; description: string };

const sampleWidgets: Widget[] = [
  { id: "theme", value: "$2.84B", change: "+12.8%", description: "Illustrative capital movement" },
  { id: "deal", value: "184", change: "+8.3%", description: "Illustrative transaction count" },
  { id: "unusual", value: "7.4×", change: "+2.1×", description: "Illustrative signal intensity" },
  { id: "founder", value: "38", change: "regions", description: "Illustrative cross-border activity" },
];

function MiniVisual({ id }: { id: WidgetId }) {
  if (id === "theme") return <svg className="insight-visual insight-visual-area" viewBox="0 0 300 92" preserveAspectRatio="none" role="img" aria-label="Illustrative rising area trend">
    <defs><linearGradient id="sample-area-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="currentColor" stopOpacity=".24"/><stop offset="100%" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
    <path className="insight-area-fill" d="M0 73 C18 70 22 58 40 62 S65 49 82 55 S108 40 126 47 S150 30 169 39 S196 24 214 31 S245 16 260 23 S286 9 300 12 L300 92 L0 92Z"/>
    <path className="insight-area-line" d="M0 73 C18 70 22 58 40 62 S65 49 82 55 S108 40 126 47 S150 30 169 39 S196 24 214 31 S245 16 260 23 S286 9 300 12"/>
    <path className="insight-chart-baseline" d="M0 91H300"/>
  </svg>;
  if (id === "deal") return <svg className="insight-visual insight-visual-bars" viewBox="0 0 300 92" preserveAspectRatio="none" role="img" aria-label="Illustrative transaction volume bars">
    {[35,48,42,61,53,72,58,67,81,64,88,76,91,72,84,68,95,79,87,73].map((h,i)=><rect key={i} x={i*15+2} y={92-h} width="9" height={h} rx="3" className={i>14?"insight-bar insight-bar-strong":"insight-bar"}/>)}
    <path className="insight-chart-baseline" d="M0 91H300"/>
  </svg>;
  if (id === "unusual") return <div className="insight-heatmap" role="img" aria-label="Illustrative activity intensity heatmap">
    {[2,1,3,4,2,1,0,2,3,4,3,1,2,4,5,3,2,1,3,4,5,4,2,1,1,2,4,5,3,2,1,0,2,3,4,5,4,2,1,2,3,4,3,2,1,0,1,2,3,4,5,4,3,2,1,2,3,4,3,2,1,1,2,3,4,5,3,2,1,0,1,2].map((v,i)=><span key={i} data-intensity={v}/>)}
  </div>;
  return <div className="insight-regions" role="img" aria-label="Illustrative regional activity distribution">
    {[["NA",82],["EU",68],["APAC",56],["ME",34],["LATAM",26]].map(([label,width])=><div className="insight-region" key={label}><span>{label}</span><i><b style={{width:width+"%"}}/></i></div>)}
  </div>;
}

export function IntelligenceObservatory() {
  const reduceMotion = useReducedMotion();
  return <section className="observatory" aria-label="Illustrative financial visualisations">
    <div className="observatory-grid">
      {sampleWidgets.map((widget) => <motion.article
        key={widget.id}
        className="insight-card insight-visual-card"
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: sampleWidgets.findIndex((item) => item.id === widget.id) * 0.06, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="insight-metric-row">
          <div className="insight-value">{widget.value}</div>
          <span className="insight-change">{widget.change}</span>
        </div>
        <MiniVisual id={widget.id} />
        <span className="insight-card-description">{widget.description}</span>
      </motion.article>)}
    </div>
    <p className="insight-sample-note">Illustrative sample data · not live intelligence</p>
  </section>;
}
