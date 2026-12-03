"use client";

import { useSyncExternalStore } from "react";

/** Breakpoint at which the feed becomes a drawer and event details become a bottom sheet. Keep in sync with app/globals.css. */
export const COMPACT_LAYOUT_QUERY = "(max-width: 760px)";
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Subscribes to a CSS media query. `serverValue` is used during SSR and hydration,
 * so pick the value whose markup is safe before the client has measured.
 */
export function useMediaQuery(query: string, serverValue: boolean): boolean {
  return useSyncExternalStore(
    (callback) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", callback);
      return () => list.removeEventListener("change", callback);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}
