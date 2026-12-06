"use client";

import { useMemo, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { GlassLayer, type GlassMaterial, type GlassOptics } from "@/components/liquid-glass/glass-layer";

export type ObservatoryGlassCardProps = {
  children?: ReactNode;
  material?: GlassMaterial;
  tint?: number;
  blur?: number;
  live?: boolean;
  backdrop?: string;
  except?: string;
  swell?: boolean;
  pull?: boolean;
  optics?: GlassOptics;
  className?: string;
  style?: CSSProperties;
} & Omit<HTMLAttributes<HTMLDivElement>, "children" | "className" | "style">;

const CARD_OPTICS: GlassOptics = {
  bendMode: "radial",
  borderColor: "#000000",
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: "#000000",
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
};
const DARK = { tintColor: "#282828", tint: 0.62, borderColor: "#ffffff", borderAlpha: 0.45, outlineColor: "#000000", outlineAlpha: 0.17 };
const FALLBACK = "border border-transparent bg-white/(--glass-card-tint) text-neutral-900 backdrop-blur-(--glass-card-blur) backdrop-saturate-150 dark:border-white/45 dark:bg-[#282828]/(--glass-card-tint-dark) dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900";
const SHADOW = "0 16.5px 36px rgba(0, 0, 0, 0.08), 0 26.4px 55.9px rgba(0, 0, 0, 0.08)";

/**
 * Local Observatory adapter: keeps the upstream GlassCard source untouched while
 * exposing GlassLayer's native pull/swell controls for tactile dashboard surfaces.
 * The capture stays scoped to the supplied backdrop selector, never the whole page.
 */
export function ObservatoryGlassCard({
  children,
  material = "clear",
  tint,
  blur = 3,
  live = false,
  backdrop,
  except,
  swell = false,
  pull = false,
  optics,
  className = "",
  style,
  ...rest
}: ObservatoryGlassCardProps) {
  const corners = /(^|\\s)!?rounded-/.test(className) ? "" : "rounded-[28px]";
  const look = {
    "--glass-card-tint": `${Math.min(1, Math.max(0, tint ?? 0.85)) * 100}%`,
    "--glass-card-tint-dark": `${Math.min(1, Math.max(0, tint ?? DARK.tint)) * 100}%`,
    "--glass-card-blur": `${Math.max(0, blur)}px`,
  } as CSSProperties;
  const glass = useMemo<GlassOptics>(() => ({
    ...CARD_OPTICS,
    ...optics,
    dark: {
      tintColor: DARK.tintColor,
      tint: tint ?? DARK.tint,
      borderColor: optics?.borderColor ?? DARK.borderColor,
      borderAlpha: optics?.borderAlpha ?? DARK.borderAlpha,
      outlineColor: optics?.outlineColor ?? DARK.outlineColor,
      outlineAlpha: optics?.outlineAlpha ?? DARK.outlineAlpha,
      ...optics?.dark,
    },
  }), [optics, tint]);

  return (
    <div data-glass-host="" className={`${corners} ${material === "clear" ? FALLBACK : ""} ${className}`} style={{ ...look, ...style }} {...rest}>
      <GlassLayer material={material} tint={tint ?? 0.85} blur={blur} live={live} backdrop={backdrop} except={except} swell={swell} pull={pull} optics={glass} />
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ zIndex: -2, boxShadow: SHADOW }} />
      {children}
    </div>
  );
}
