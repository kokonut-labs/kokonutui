"use client";

import { type CSSProperties, lazy, type ReactNode, Suspense } from "react";
import { INK, SOFT } from "@/components/landing/home/styles";
import { cn } from "@/lib/utils";
import { OG_HEIGHT, OG_WIDTH, type Theme, useFrameTheme } from "./frames";
import { OgLogo } from "./logo";

const LenticularCard = lazy(
  () => import("@/components/kokonutui/lenticular-card")
);
const SpendingRing = lazy(() => import("@/components/kokonutui/spending-ring"));
const NowPlaying = lazy(() => import("@/components/kokonutui/now-playing"));
const AITodo = lazy(() => import("@/components/kokonutui/ai-todo"));
const MetricCard = lazy(() => import("@/components/kokonutui/metric-card"));

/** No file to play, so the record turns without waiting for a press. */
const TRACKS = [{ title: "Low Tide", artist: "Pale Harbor", duration: 192 }];

/** Passed in, so the list holds still instead of playing its demo. */
const TODOS = [
  { id: "notes", content: "Read the launch notes", status: "completed" },
  { id: "draft", content: "Draft the pricing page", status: "completed" },
  { id: "build", content: "Building the pricing page", status: "in_progress" },
  { id: "phone", content: "Check it on a phone", status: "pending" },
  { id: "pr", content: "Open the pull request", status: "pending" },
  { id: "post", content: "Post the changelog", status: "pending" },
] as const;

/** A live part at its own size, placed in frame pixels. */
function Placed({
  left,
  top,
  width,
  children,
}: {
  left: number;
  top: number;
  width: number;
  children: ReactNode;
}) {
  const style: CSSProperties = { left, top, width };
  return (
    <div className="absolute flex justify-center" style={style}>
      <Suspense>{children}</Suspense>
    </div>
  );
}

/**
 * The homepage's link preview, which the README shows too: the tagline, large
 * enough to read in a feed, beside live parts that run off the edges.
 */
export function CoverFrame({ theme, count }: { theme: Theme; count: string }) {
  useFrameTheme(theme);
  return (
    <div className={theme}>
      <div
        className={cn(
          "relative overflow-hidden bg-[#f4f4f4] antialiased dark:bg-[#0b0b0b]",
          INK
        )}
        data-og-frame
        style={{ width: OG_WIDTH, height: OG_HEIGHT }}
      >
        <div className="absolute inset-y-0 left-14 flex flex-col justify-between py-12">
          <span className="flex items-center gap-3 font-medium text-[25px] tracking-[-0.02em]">
            <OgLogo dark={theme === "dark"} size={36} />
            Kokonut UI
          </span>
          <div className="flex flex-col gap-8">
            <h1 className="font-semibold text-[88px] leading-[0.95] tracking-[-0.055em]">
              UI and AI
              <br />
              components
              <br />
              for building
              <br />
              apps.
            </h1>
            <p className={cn("text-[24px] tracking-[-0.015em]", SOFT)}>
              {count} React components, free and open source.
            </p>
          </div>
        </div>
        <Placed left={628} top={-92} width={304}>
          <LenticularCard />
        </Placed>
        <Placed left={628} top={412} width={304}>
          <SpendingRing />
        </Placed>
        <Placed left={956} top={-92} width={384}>
          <NowPlaying autoPlay tracks={TRACKS} />
        </Placed>
        <Placed left={952} top={192} width={400}>
          <AITodo todos={[...TODOS]} />
        </Placed>
        <Placed left={956} top={526} width={400}>
          <MetricCard />
        </Placed>
      </div>
    </div>
  );
}
