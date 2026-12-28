"use client";

import { LockIcon, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CELL,
  EASE_COLORS,
  FOCUS_INSET,
  LINE,
  MONO,
  SOFT,
} from "@/components/landing/home/styles";
import { getProPeek, PRO_LANDING_URL, proPeekUrl } from "@/lib/pro-peeks";
import { cn } from "@/lib/utils";

/**
 * Where the film waits, and the button to press there, in % of the frame. Each
 * press plays on to the next stop.
 */
const STOPS = [
  { at: 0.1, label: "Connect source", x: 15.63, y: 55.46, w: 29.1, h: 6.72 },
  { at: 1.5, label: "Invite teammates", x: 15.63, y: 65.13, w: 31.15, h: 6.72 },
  { at: 2.9, label: "Browse templates", x: 15.63, y: 74.79, w: 32.1, h: 6.72 },
  { at: 4.3, label: "Create alert", x: 15.63, y: 84.45, w: 24.12, h: 6.72 },
  { at: 5.7, label: "Review steps", x: 43.26, y: 39.08, w: 27.36, h: 7.56 },
];

const LAST = STOPS.length - 1;

/**
 * The Pro checklist, filmed step by step. Pressing its button plays the real
 * animation up to the next step, so it can be tried without its code.
 */
export function OnboardingPeek() {
  const peek = getProPeek("onboarding-checklist");
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [stop, setStop] = useState(0);
  const { label, x, y, w, h } = STOPS[stop];

  const videos = useCallback(
    () => [...(stage.current?.querySelectorAll("video") ?? [])],
    []
  );

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const jump = (to: number) => {
    for (const video of videos()) {
      video.pause();
      video.currentTime = STOPS[to].at;
    }
  };

  const press = () => {
    const next = stop === LAST ? 0 : stop + 1;
    cancelAnimationFrame(frame.current);
    setStop(next);
    if (
      next === 0 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      jump(next);
      return;
    }
    // A press before the last step finished starts from where that one ends.
    for (const video of videos()) {
      video.currentTime = Math.max(video.currentTime, STOPS[stop].at);
      video.play().catch(() => jump(next));
    }
    const watch = () => {
      if (videos().every((video) => video.currentTime >= STOPS[next].at)) {
        jump(next);
        return;
      }
      frame.current = requestAnimationFrame(watch);
    };
    frame.current = requestAnimationFrame(watch);
  };

  if (!peek) {
    return null;
  }

  return (
    <figure
      className={cn("not-prose w-full border", LINE, CELL)}
      data-nosnippet
    >
      <a
        className={cn(
          "flex h-10 items-center justify-between gap-4 border-b px-3.5",
          LINE,
          "hover:bg-black/[0.03] dark:hover:bg-white/[0.04]",
          EASE_COLORS,
          FOCUS_INSET
        )}
        href={proPeekUrl(peek)}
        rel="noopener"
        target="_blank"
      >
        <span
          className={cn(
            MONO,
            "truncate text-[12px] text-black/55 dark:text-white/50"
          )}
        >
          npx shadcn@latest add @kokonutui-pro/{peek.name}
        </span>
        <span
          className={cn(
            MONO,
            "inline-flex shrink-0 items-center gap-1.5 text-[#FF2D55] text-[11.5px]"
          )}
        >
          <LockIcon aria-hidden className="size-3" />
          PRO
        </span>
      </a>

      <div className="p-2 md:p-4">
        <div className="flex justify-center rounded-xl bg-[#f4f4f5] py-4 dark:bg-[#111113]">
          <div
            className="relative aspect-[480/476] w-full max-w-[480px]"
            ref={stage}
          >
            {(["light", "dark"] as const).map((theme) => (
              // Same bare picture as the stage around it, so no edge shows.
              <video
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 size-full",
                  theme === "light" ? "dark:hidden" : "hidden dark:block"
                )}
                key={theme}
                muted
                playsInline
                preload="auto"
                src={`/media/onboarding-checklist-${theme}.mp4#t=0.1`}
                tabIndex={-1}
              />
            ))}
            <button
              aria-label={`${label}, step ${Math.min(stop + 2, 5)} of 5`}
              className="absolute cursor-pointer rounded-[8px] outline-none transition-colors duration-150 ease-out after:absolute after:-inset-2 hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:hover:bg-black/10"
              onClick={press}
              style={{
                left: `${x}%`,
                top: `${y}%`,
                width: `${w}%`,
                height: `${h}%`,
              }}
              type="button"
            />
          </div>
        </div>
      </div>

      <div
        className={cn(
          "flex min-h-11 items-center justify-between gap-3 border-t px-3.5 text-[13px]",
          LINE,
          SOFT
        )}
      >
        <span>
          {stop === LAST
            ? "All set. That's the whole list."
            : `Press “${label}” to finish the step.`}
        </span>
        {stop > 0 ? (
          <button
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 hover:text-black dark:hover:text-white",
              EASE_COLORS,
              FOCUS_INSET
            )}
            onClick={() => {
              cancelAnimationFrame(frame.current);
              jump(0);
              setStop(0);
            }}
            type="button"
          >
            <RotateCcw aria-hidden className="size-3.5" />
            Restart
          </button>
        ) : null}
      </div>

      <a
        className={cn(
          "flex h-10 items-center justify-between border-t px-3.5 font-medium text-[#FF2D55] text-[13px] hover:bg-[#FF2D55]/[0.06]",
          LINE,
          EASE_COLORS,
          FOCUS_INSET
        )}
        href={PRO_LANDING_URL}
        rel="noopener"
        target="_blank"
      >
        Get Kokonut UI Pro
        <span className={cn(MONO, "text-[11px]")}>PRO</span>
      </a>
    </figure>
  );
}
