"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  EASE_COLORS,
  FOCUS_INSET,
  LINE,
  SOFT,
} from "@/components/landing/home/styles";
import type { ProFilm as Film, FilmSpot } from "@/lib/pro-peeks";
import { cn } from "@/lib/utils";

const SPOT = cn(
  "absolute cursor-pointer rounded-full outline-none after:absolute after:inset-x-0 after:-inset-y-2",
  "hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:hover:bg-black/10",
  EASE_COLORS
);

const place = ({ x, y, w, h }: FilmSpot) => ({
  left: `${x}%`,
  top: `${y}%`,
  width: `${w}%`,
  height: `${h}%`,
});

/**
 * A Pro component filmed step by step. Pressing its button plays the real
 * animation up to the next stop, so it can be tried without its code. The last
 * button leads to Pro.
 */
export function ProFilm({
  name,
  film,
  href,
}: {
  name: string;
  film: Film;
  href: string;
}) {
  const { stops, end } = film;
  const last = stops.length;
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [stop, setStop] = useState(0);
  const done = stop === last;
  const timeOf = (index: number) => (index === last ? end : stops[index]).at;

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const videos = () => [
    ...(stage.current?.querySelectorAll<HTMLVideoElement>("video") ?? []),
  ];

  // Both themes move together, so switching keeps the step.
  const jump = (to: number) => {
    cancelAnimationFrame(frame.current);
    for (const video of videos()) {
      video.pause();
      video.currentTime = timeOf(to);
    }
    setStop(to);
  };

  const press = () => {
    const next = stop + 1;
    const video = videos().find((item) => item.offsetWidth > 0);
    if (
      !video ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      jump(next);
      return;
    }
    cancelAnimationFrame(frame.current);
    setStop(next);
    // A press before the last step finished starts from where that one ends.
    if (video.currentTime < timeOf(stop)) {
      video.currentTime = timeOf(stop);
    }
    video.play().catch(() => jump(next));
    const watch = () => {
      if (video.currentTime >= timeOf(next)) {
        jump(next);
        return;
      }
      frame.current = requestAnimationFrame(watch);
    };
    frame.current = requestAnimationFrame(watch);
  };

  return (
    <>
      <div className="p-2 md:p-4">
        <div className="flex justify-center rounded-xl bg-[#f4f4f5] py-4 dark:bg-[#111113]">
          <div
            className="relative w-full"
            ref={stage}
            style={{
              maxWidth: film.width,
              aspectRatio: `${film.width} / ${film.height}`,
            }}
          >
            {(["light", "dark"] as const).map((theme) => (
              <video
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 size-full",
                  theme === "light" ? "dark:hidden" : "hidden dark:block"
                )}
                key={theme}
                muted
                playsInline
                poster={`/media/${name}-${theme}.webp`}
                preload="metadata"
                src={`/media/${name}-${theme}.mp4#t=${stops[0].at}`}
                tabIndex={-1}
              />
            ))}
            {done ? (
              <>
                <a
                  className={SPOT}
                  href={href}
                  rel="noopener"
                  style={place(end)}
                  target="_blank"
                >
                  <span className="sr-only">
                    {end.label}, in Kokonut UI Pro
                  </span>
                </a>
                <button
                  aria-label={end.again.label}
                  className={SPOT}
                  onClick={() => jump(0)}
                  style={place(end.again)}
                  type="button"
                />
              </>
            ) : (
              <button
                aria-label={`${stops[stop].label}, step ${stop + 1} of ${last}`}
                className={SPOT}
                onClick={press}
                style={place(stops[stop])}
                type="button"
              />
            )}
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
        <span aria-live="polite">
          {done ? end.note : `Press “${stops[stop].label}” to finish the step.`}
        </span>
        {stop > 0 ? (
          <button
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 hover:text-black dark:hover:text-white",
              EASE_COLORS,
              FOCUS_INSET
            )}
            onClick={() => jump(0)}
            type="button"
          >
            <RotateCcw aria-hidden className="size-3.5" />
            Restart
          </button>
        ) : null}
      </div>
    </>
  );
}
