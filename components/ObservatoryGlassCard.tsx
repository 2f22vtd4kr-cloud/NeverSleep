"use client";

import { useMemo, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { GlassLayer, type GlassMaterial, type GlassOptics } from "@/components/liquid-glass/glass-layer";

type ObservatoryGlassCardProps = {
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
} & Omit<HTMLAttributes<HTMLDivElement>, "children" | "className">;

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

const DARK = {
  tintColor: "#282828",
  tint: 0.62,
  borderColor: "#ffffff",
  borderAlpha: 0.45,
  outlineColor: "#000000",
  outlineAlpha: 0.17,
};
const TINT = 0.85;
const BLUR = 3;
const fallback: Record<GlassMaterial, string> = {
  clear:
    "border border-transparent bg-white/(--glass-card-tint) text-neutral-900 backdrop-blur-(--glass-card-blur) backdrop-saturate-150 dark:border-white/45 dark:bg-[#282828]/(--glass-card-tint-dark) dark:text-white data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900",
  tinted: "",
};

/**
 * Local Observatory adapter over the upstream GlassLayer. Keeping the vendor
 * GlassCard untouched lets this one surface opt into native pull physics.
 */
export function ObservatoryGlassCard({
  children,
  material = "clear",
  tint,
  blur = BLUR,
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
  const look = {
    "--glass-card-tint": `${Math.min(1, Math.max(0, tint ?? TINT)) * 100}%`,
    "--glass-card-tint-dark": `${Math.min(1, Math.max(0, tint ?? DARK.tint)) * 100}%`,
    "--glass-card-blur": `${Math.max(0, blur)}px`,
  } as CSSProperties;

  const glass = useMemo<GlassOptics>(
    () => ({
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
    }),
    [optics, tint],
  );

  return (
    <div data-glass-host="" className={`${fallback[material]} ${className}`} style={{ ...look, ...style }} {...rest}>
      <GlassLayer
        material={material}
        tint={tint ?? TINT}
        blur={blur}
        live={live}
        backdrop={backdrop}
        except={except}
        swell={swell}
        pull={pull}
        optics={glass}
      />
      {children}
    </div>
  );
}
