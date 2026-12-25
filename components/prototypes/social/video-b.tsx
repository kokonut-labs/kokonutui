"use client";

import { Check, Maximize, Volume2, VolumeX } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  type MotionValue,
  motion,
  useMotionValueEvent,
  useTransform,
} from "motion/react";
import { type PointerEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  CARD,
  Clock,
  chapterAt,
  chapterEnd,
  clamp,
  clock,
  drawCover,
  EASE,
  FILM,
  FOCUS,
  PlayGlyph,
  useFrames,
  useMedia,
} from "./lib";

function Row({
  index,
  time,
  active,
  done,
  canvas,
  onSeek,
}: {
  index: number;
  time: MotionValue<number>;
  active: boolean;
  done: boolean;
  canvas: (el: HTMLCanvasElement | null) => void;
  onSeek: (t: number, play?: boolean) => void;
}) {
  const { title, start } = FILM.chapters[index];
  const length = chapterEnd(index) - start;
  const progress = useTransform(time, (t) => clamp((t - start) / length, 0, 1));
  const left = useTransform(progress, (p) => `${p * 100}%`);
  const clip = useTransform(progress, (p) => `inset(0 ${(1 - p) * 100}% 0 0)`);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);

  const at = (e: PointerEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return (
      start + clamp((e.clientX - rect.left) / rect.width, 0, 0.995) * length
    );
  };

  return (
    <li>
      <button
        aria-current={active || undefined}
        aria-label={`${title}, ${clock(length)}`}
        className={cn(
          "group relative isolate flex w-full touch-pan-y select-none items-center gap-3 overflow-hidden rounded-2xl p-1.5 pr-3.5 text-left transition-colors duration-150",
          active
            ? "bg-zinc-100/70 dark:bg-white/[0.05]"
            : "hover:bg-zinc-100/70 dark:hover:bg-white/[0.05]",
          FOCUS,
          "focus-visible:ring-inset focus-visible:ring-offset-0"
        )}
        onClick={() => {
          if (!drag.current?.moved) {
            onSeek(start, true);
          }
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { x: e.clientX, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!(d && e.buttons)) {
            return;
          }
          if (Math.abs(e.clientX - d.x) > 4) {
            d.moved = true;
          }
          if (d.moved) {
            onSeek(at(e));
          }
        }}
        type="button"
      >
        {active && (
          <>
            <motion.span
              aria-hidden
              className="absolute inset-0 -z-10 bg-orange-500/[0.13] dark:bg-orange-400/[0.16]"
              style={{ clipPath: clip }}
            />
            <motion.span
              aria-hidden
              className="absolute inset-y-0 -z-10 w-0.5 -translate-x-full bg-orange-500 dark:bg-orange-400"
              style={{ left }}
            />
          </>
        )}
        <canvas
          className={cn(
            "h-11 w-[74px] shrink-0 rounded-[10px] bg-zinc-200 transition-opacity duration-200 dark:bg-zinc-800",
            done && "opacity-50"
          )}
          height={88}
          ref={canvas}
          width={148}
        />
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block truncate font-medium text-[14px] transition-colors duration-200",
              done && "text-zinc-500 dark:text-zinc-400"
            )}
          >
            {title}
          </span>
          <span className="block text-[12.5px] text-zinc-500 tabular-nums dark:text-zinc-400">
            {clock(start)}
          </span>
        </span>
        <span className="relative flex h-5 w-9 items-center justify-end text-[12.5px] text-zinc-500 tabular-nums dark:text-zinc-400">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              initial={{ opacity: 0, scale: 0.8 }}
              key={done ? "done" : "time"}
              transition={{ duration: 0.18, ease: EASE }}
            >
              {done ? (
                <Check
                  aria-label="Watched"
                  className="size-4 text-zinc-900 dark:text-zinc-100"
                />
              ) : (
                clock(length)
              )}
            </motion.span>
          </AnimatePresence>
        </span>
      </button>
    </li>
  );
}

/** The chapter list is the timeline: every row fills as it plays. */
export default function VideoChapters() {
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const { time, playing, seek, play, toggle } = useMedia(video, FILM.duration);
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const [muted, setMuted] = useState(false);
  useMotionValueEvent(time, "change", (t) =>
    setActive(t >= FILM.duration ? FILM.chapters.length : chapterAt(t))
  );
  useFrames(
    FILM.chapters.map((c, i) => (c.start + chapterEnd(i)) / 2),
    (i, el) => {
      const canvas = canvases.current[i];
      if (canvas) {
        drawCover(canvas, el, 0, canvas.width, canvas.height);
      }
    }
  );
  const now = Math.min(active, FILM.chapters.length - 1);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          CARD,
          "grid w-full max-w-[860px] gap-2 p-2 md:grid-cols-[minmax(0,1fr)_288px]"
        )}
        ref={root}
      >
        <div className="relative aspect-video overflow-hidden rounded-2xl bg-zinc-950 md:aspect-auto md:min-h-[312px]">
          <video
            className="absolute inset-0 size-full object-cover"
            muted={muted}
            onClick={() => {
              setTouched(true);
              toggle();
            }}
            playsInline
            poster={FILM.poster}
            preload="metadata"
            ref={video}
            src={FILM.src}
          >
            <track kind="captions" />
          </video>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.6),rgb(0_0_0/0.28)_45%,transparent)] p-3 pt-14 text-white">
            <div className="flex items-center gap-1">
              <button
                aria-label={playing ? "Pause" : "Play"}
                className="pointer-events-auto flex size-11 items-center justify-center rounded-full bg-white text-zinc-950 outline-none transition-colors hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black/50"
                onClick={() => {
                  setTouched(true);
                  toggle();
                }}
                type="button"
              >
                <PlayGlyph playing={playing} />
              </button>
              <div className="ml-2 min-w-0 flex-1">
                <span className="relative block h-[22px] overflow-hidden">
                  <AnimatePresence initial={false}>
                    <motion.span
                      animate={{ y: 0, opacity: 1 }}
                      className="absolute inset-x-0 truncate font-medium text-[15px] leading-[22px]"
                      exit={{ y: -18, opacity: 0 }}
                      initial={{ y: 18, opacity: 0 }}
                      key={touched ? now : "title"}
                      transition={{ duration: 0.32, ease: EASE }}
                    >
                      {touched ? FILM.chapters[now].title : FILM.title}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className="block text-[12.5px] text-white/75 tabular-nums">
                  <Clock time={time} /> / {clock(FILM.duration)}
                </span>
              </div>
              <button
                aria-label={muted ? "Unmute" : "Mute"}
                className="pointer-events-auto flex size-10 items-center justify-center rounded-full outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset"
                onClick={() => setMuted((v) => !v)}
                type="button"
              >
                {muted ? (
                  <VolumeX aria-hidden className="size-[18px]" />
                ) : (
                  <Volume2 aria-hidden className="size-[18px]" />
                )}
              </button>
              <button
                aria-label="Full screen"
                className="pointer-events-auto flex size-10 items-center justify-center rounded-full outline-none transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset"
                onClick={() => video.current?.requestFullscreen?.()}
                type="button"
              >
                <Maximize aria-hidden className="size-4" />
              </button>
            </div>
          </div>
        </div>
        <ol className="flex flex-col justify-between gap-0.5">
          {FILM.chapters.map((c, i) => (
            <Row
              active={active === i}
              canvas={(el) => {
                canvases.current[i] = el;
              }}
              done={i < active}
              index={i}
              key={c.title}
              onSeek={(t, start) => {
                setTouched(true);
                seek(t);
                if (start) {
                  play();
                }
              }}
              time={time}
            />
          ))}
        </ol>
      </div>
    </MotionConfig>
  );
}
