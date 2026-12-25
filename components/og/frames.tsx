"use client";

import { useEffect } from "react";

export type Theme = "light" | "dark";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

/**
 * Fixes the page to the frame's theme, whatever the browser prefers: the
 * page's own theme class would leak into a light frame.
 */
export function useFrameTheme(theme: Theme) {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.classList.toggle("light", theme === "light");
    root.style.colorScheme = theme;
  }, [theme]);
}
