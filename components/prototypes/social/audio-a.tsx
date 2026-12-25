"use client";

import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useTransform,
} from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  CARD,
  Clock,
  clamp,
  clock,
  FOCUS,
  PlayGlyph,
  useMedia,
  useSize,
} from "./lib";

const DURATION = 30.88;
const SPEEDS = [1, 1.25, 1.5, 2];
/** Every sentence with the second it starts and ends, one group per paragraph. */
const ARTICLE = [
  [
    ["For a week I walked to work without headphones.", 0.15, 2.87],
    ["I wanted to know what I was covering up.", 3.17, 5.67],
  ],
  [
    ["The first morning was mostly traffic.", 6.42, 9.02],
    [
      "By Wednesday I could tell the bakery was open from half a street away, because the door sticks and somebody always kicks it.",
      9.32,
      16.89,
    ],
  ],
  [
    ["Nothing dramatic happened.", 17.64, 19.46],
    [
      "I just started arriving with a clear head, and with something small to tell people.",
      19.76,
      24.34,
    ],
  ],
  [
    ["The headphones are back in the drawer now.", 25.09, 27.79],
    ["I still take them on trains.", 28.09, 30.13],
  ],
] as [string, number, number][][];
const SENTENCES = ARTICLE.flat();

type Point = [time: number, y: number];

// Reads one axis of a list of points off the other.
function along(points: Point[], value: number, from: 0 | 1) {
  const to = from === 0 ? 1 : 0;
  if (!points.length) {
    return 0;
  }
  if (value <= points[0][from]) {
    return points[0][to];
  }
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (value <= b[from]) {
      const p = (value - a[from]) / (b[from] - a[from] || 1);
      return a[to] + (b[to] - a[to]) * p;
    }
  }
  return points[points.length - 1][to];
}

/** The play button rides down the margin beside the line being read. */
export default function AudioArticle() {
  const audio = useRef<HTMLAudioElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const { width } = useSize(body);
  const { time, playing, ended, seek, play, toggle } = useMedia(
    audio,
    DURATION
  );
  const [points, setPoints] = useState<Point[]>([]);
  const [started, setStarted] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [line, setLine] = useState(-1);
  const [speed, setSpeed] = useState(0);
  const drag = useRef<{ y: number; from: number; moved: boolean } | null>(null);

  // Where each paragraph starts and ends on the page, against when it is read.
  useLayoutEffect(() => {
    const el = body.current;
    if (!(el && width)) {
      return;
    }
    const next: Point[] = [];
    el.querySelectorAll<HTMLElement>("p").forEach((p, i) => {
      const group = ARTICLE[i];
      const lead = 13;
      next.push([group[0][1], p.offsetTop + lead]);
      next.push([
        group[group.length - 1][2],
        p.offsetTop + p.offsetHeight - lead,
      ]);
    });
    setPoints(next);
  }, [width]);

  useEffect(() => {
    if (audio.current) {
      audio.current.playbackRate = SPEEDS[speed];
    }
  }, [speed]);

  useMotionValueEvent(time, "change", (t) =>
    setLine(SENTENCES.findLastIndex((s) => s[1] <= t + 0.05))
  );

  const top = points[0]?.[1] ?? 0;
  const bottom = points.at(-1)?.[1] ?? 0;
  const y = useTransform(time, (t) => along(points, t, 0) - 18);
  const fill = useTransform(time, (t) =>
    bottom > top ? (along(points, t, 0) - top) / (bottom - top) : 0
  );
  const live = started && !ended;
  const lead = width < 400 ? 48 : 56;

  const press = () => {
    if (!started || ended) {
      setStarted(true);
      seek(0);
      play();
    } else {
      toggle();
    }
  };

  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[
      e.key
    ];
    if (step && live) {
      e.preventDefault();
      const next = clamp(line + step, 0, SENTENCES.length - 1);
      seek(SENTENCES[next][1]);
    }
  };

  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!(d && live)) {
      return;
    }
    if (!d.moved && Math.abs(e.clientY - d.y) > 4) {
      d.moved = true;
      setDragging(true);
    }
    if (d.moved) {
      seek(along(points, d.from + e.clientY - d.y, 1));
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <article className={cn(CARD, "w-full max-w-lg px-5 pt-7 pb-8 sm:px-8")}>
        {/* biome-ignore lint/a11y/useMediaCaption: the text on the page is the transcript */}
        <audio
          onEnded={() => setLine(-1)}
          preload="metadata"
          ref={audio}
          src="/prototypes/article.mp3"
        />
        <header className="pl-12 sm:pl-14">
          <h3 className="text-balance font-semibold text-[22px] leading-tight tracking-tight">
            A week without headphones
          </h3>
          <div className="relative mt-3 flex h-9 items-center text-[13px] text-zinc-500 dark:text-zinc-400">
            <AnimatePresence initial={false}>
              {live && (
                <motion.div
                  animate={{ opacity: 1 }}
                  className="flex items-center gap-2 tabular-nums"
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  initial={{ opacity: 0 }}
                  transition={{ duration: 0.25, delay: 0.15 }}
                >
                  <span>
                    <Clock
                      className="text-zinc-900 dark:text-zinc-100"
                      time={time}
                    />{" "}
                    / {clock(Math.round(DURATION))}
                  </span>
                  <button
                    aria-label={`Speed ${SPEEDS[speed]}x`}
                    className={cn(
                      "relative h-7 rounded-full bg-zinc-100 px-2.5 font-medium text-[12px] text-zinc-900 transition-colors after:absolute after:-inset-2 hover:bg-zinc-200 dark:bg-white/10 dark:text-zinc-100 dark:hover:bg-white/15",
                      FOCUS
                    )}
                    onClick={() => setSpeed((s) => (s + 1) % SPEEDS.length)}
                    type="button"
                  >
                    {SPEEDS[speed]}×
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>

        <div className="relative mt-4" ref={body}>
          {/* The margin is the track. */}
          <div
            aria-hidden
            className={cn(
              "absolute left-[17px] w-0.5 overflow-hidden rounded-full bg-zinc-200 transition-opacity duration-300 dark:bg-white/10",
              live ? "opacity-100" : "opacity-0"
            )}
            style={{ top, height: Math.max(0, bottom - top) }}
          >
            <motion.div
              className="size-full origin-top bg-orange-500"
              style={{ scaleY: fill }}
            />
          </div>

          <motion.div className="absolute top-0 left-0 z-10" style={{ y }}>
            <motion.button
              animate={{
                x: live ? 0 : lead,
                y: live ? 0 : -(top + 34),
                width: live ? 36 : 172,
              }}
              aria-label={
                live
                  ? `${playing ? "Pause" : "Play"}, arrow keys move by sentence`
                  : "Listen to this article, 31 seconds"
              }
              className={cn(
                "relative flex h-9 items-center overflow-hidden whitespace-nowrap rounded-full bg-orange-600 font-medium text-[13px] text-white transition-colors hover:bg-orange-700",
                live && "cursor-grab touch-none active:cursor-grabbing",
                FOCUS
              )}
              initial={false}
              onClick={() => {
                if (!drag.current?.moved) {
                  press();
                }
                drag.current = null;
              }}
              onKeyDown={onKey}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = {
                  y: e.clientY,
                  from: along(points, time.get(), 0),
                  moved: false,
                };
              }}
              onPointerMove={onMove}
              onPointerUp={() => setDragging(false)}
              transition={{ type: "spring", duration: 0.6, bounce: 0.12 }}
              type="button"
            >
              <span className="flex size-9 shrink-0 items-center justify-center">
                <PlayGlyph playing={playing && !dragging} size={16} />
              </span>
              <span
                className={cn(
                  "transition-opacity duration-150",
                  live && "opacity-0"
                )}
              >
                {ended ? "Listen again" : "Listen"}
                <span className="pl-2 text-white/80 tabular-nums">
                  {ended ? "" : "31 seconds"}
                </span>
              </span>
            </motion.button>
          </motion.div>

          <div className="space-y-4 pl-12 sm:pl-14">
            {ARTICLE.map((group, p) => (
              <p
                className="text-pretty text-[15px] leading-[26px]"
                key={group[0][0]}
              >
                {group.map((s) => {
                  const i = SENTENCES.indexOf(s);
                  return (
                    <span
                      className={cn(
                        "transition-colors duration-300",
                        live && i !== line
                          ? "text-zinc-500 dark:text-zinc-400"
                          : "text-zinc-900 dark:text-zinc-50"
                      )}
                      key={`${p}-${s[1]}`}
                    >
                      {s[0]}{" "}
                    </span>
                  );
                })}
              </p>
            ))}
          </div>
        </div>
      </article>
    </MotionConfig>
  );
}
