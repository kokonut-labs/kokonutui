"use client";

import { type ReactNode, Suspense, useEffect } from "react";
import { LIVE, LiveFallback } from "@/components/landing/home/live";
import { CELL, GRID, INK, LINE, MONO } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";
import { OgLogo } from "./logo";

/** What a frame needs to know about a part; plain data from the server. */
export interface FramePart {
  code: string;
  name: string;
  title: string;
  category: string;
  description?: string;
  dependencies: string[];
}

export type Theme = "light" | "dark";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

/* Meta type is set larger than the site's 11.5px: a link preview is shown at
   about 40% of its size in a feed, so anything smaller turns to grain. */
export const META = cn(MONO, "text-[15px] text-black/50 dark:text-white/50");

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

/**
 * One 1200 by 630 canvas, in a fixed theme, so a screenshot of it is the
 * link-preview image.
 */
export function Canvas({
  theme,
  children,
}: {
  theme: Theme;
  children: ReactNode;
}) {
  useFrameTheme(theme);

  return (
    <div className={theme}>
      <div
        className={cn(
          "flex flex-col overflow-hidden bg-white p-7 antialiased dark:bg-black",
          INK
        )}
        data-og-frame
        style={{ width: OG_WIDTH, height: OG_HEIGHT }}
      >
        <div className={cn("grid min-h-0 flex-1 border", GRID, LINE)}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function MetaRow({ cells }: { cells: ReactNode[] }) {
  return (
    <div className={cn("grid h-[54px] grid-cols-4", GRID)}>
      {cells.map((cell, i) => (
        <div
          className={cn("flex items-center gap-2.5 px-5", CELL)}
          // The row is fixed per frame, so the position is its identity.
          // biome-ignore lint/suspicious/noArrayIndexKey: static row
          key={i}
        >
          {cell}
        </div>
      ))}
    </div>
  );
}

export function Brand({ theme }: { theme: Theme }) {
  return (
    <>
      <OgLogo dark={theme === "dark"} size={24} />
      <span className="font-medium text-[18px] tracking-[-0.01em]">
        Kokonut UI
      </span>
    </>
  );
}

export const SITE_META = [
  "Components for apps",
  "React, Tailwind CSS, Motion",
  "Free and open source",
];

export function Live({ name }: { name: string }) {
  const entry = LIVE[name];
  if (!entry) {
    return null;
  }
  const Demo = entry.Component;
  return (
    <Suspense fallback={<LiveFallback />}>
      <Demo />
    </Suspense>
  );
}
