"use client";

import { Undo2 } from "lucide-react";
import {
  AnimatePresence,
  type AnimationPlaybackControls,
  animate,
  MotionConfig,
  type MotionValue,
  motion,
  useMotionValueEvent,
  useTransform,
} from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  CARD,
  Clock,
  clamp,
  clock,
  EASE,
  FOCUS,
  PlayGlyph,
  useMedia,
  useSize,
} from "./lib";

const DURATION = 77;
const PPS = 11;
const SPEEDS = [1, 1.25, 1.5, 2];
const PARTS = [
  { title: "On the riverbank", start: 0 },
  { title: "Pink eyes", start: 16.4 },
  { title: "The watch", start: 32.3 },
  { title: "Down the rabbit-hole", start: 49.7 },
  { title: "Falling", start: 64.8 },
];
const partAt = (t: number) =>
  Math.max(
    0,
    PARTS.findLastIndex((p) => p.start <= t + 0.05)
  );
const TICKS = Array.from({ length: DURATION + 1 }, (_, i) => i);
const RINGS = [0, 1, 2, 3, 4, 5, 6];

/** The cover: rings of a burrow that open as the story goes down it. */
function Cover({ time }: { time: MotionValue<number> }) {
  return (
    <svg
      aria-hidden="true"
      className="aspect-[3/4] w-[92px] shrink-0 rounded-[10px] sm:w-[108px]"
      viewBox="0 0 108 144"
    >
      <rect fill="#1f4d3f" height="144" width="108" />
      {RINGS.map((i) => (
        <Ring index={i} key={i} time={time} />
      ))}
      <text
        fill="#f4e9d2"
        fontFamily="Georgia, serif"
        fontSize="10.5"
        x="10"
        y="20"
      >
        Alice’s Adventures
      </text>
      <text
        fill="#f4e9d2"
        fontFamily="Georgia, serif"
        fontSize="10.5"
        x="10"
        y="33"
      >
        in Wonderland
      </text>
      <rect fill="#000" height="144" opacity="0.16" width="3" />
      <rect fill="#fff" height="144" opacity="0.1" width="1" x="3" />
    </svg>
  );
}

function Ring({ index, time }: { index: number; time: MotionValue<number> }) {
  const depth = useTransform(time, (t) => (index + t / 9) % RINGS.length);
  const rx = useTransform(depth, (d) => 3 + d ** 1.75 * 3.1);
  const ry = useTransform(depth, (d) => 1.6 + d ** 1.75 * 1.7);
  const cy = useTransform(depth, (d) => 112 - d * 3.4);
  const opacity = useTransform(depth, [0, 0.6, 5, 7], [0, 1, 1, 0]);
  return (
    <motion.ellipse
      cx="58"
      fill="none"
      stroke="#e8a33d"
      strokeWidth="1.6"
      style={{ rx, ry, cy, opacity }}
    />
  );
}

/** A ruler you pull under the needle, and a way back if you slip. */
export default function AudioBook() {
  const audio = useRef<HTMLAudioElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const ticks = useRef<(HTMLSpanElement | null)[]>([]);
  const { width } = useSize(ruler);
  const { time, playing, seek, play, pause, toggle } = useMedia(
    audio,
    DURATION
  );
  const [part, setPart] = useState(0);
  const [second, setSecond] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [back, setBack] = useState<number | null>(null);
  const x = useTransform(time, (t) => -t * PPS);
  const glide = useRef<AnimationPlaybackControls>(undefined);
  const drag = useRef({
    x: 0,
    from: 0,
    v: 0,
    last: 0,
    lastX: 0,
    on: false,
    resume: false,
  });

  useEffect(() => {
    if (audio.current) {
      audio.current.playbackRate = SPEEDS[speed];
    }
  }, [speed]);

  // Ticks stand up as they pass the needle.
  const stand = useCallback((t: number) => {
    ticks.current.forEach((el, i) => {
      if (el) {
        const near = Math.exp(-((i - t) ** 2) / 7);
        el.style.transform = `scaleY(${(0.55 + near * 0.45).toFixed(3)})`;
      }
    });
  }, []);
  useEffect(() => stand(0), [stand]);
  useMotionValueEvent(time, "change", (t) => {
    stand(t);
    setPart(partAt(t));
    setSecond(Math.floor(t));
  });

  useEffect(() => {
    if (back === null) {
      return;
    }
    const id = setTimeout(() => setBack(null), 7000);
    return () => clearTimeout(id);
  }, [back]);

  const leave = (from: number, to: number) => {
    if (Math.abs(to - from) > 6) {
      setBack(from);
    }
  };

  const glideTo = (to: number, done?: () => void) => {
    glide.current?.stop();
    glide.current = animate(time.get(), clamp(to, 0, DURATION - 0.05), {
      duration: 0.55,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: seek,
      onComplete: done,
    });
  };

  const jump = (to: number) => {
    const was = playing || drag.current.resume;
    drag.current.resume = was;
    pause();
    glideTo(to, () => {
      if (drag.current.resume) {
        drag.current.resume = false;
        play();
      }
    });
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    glide.current?.stop();
    drag.current = {
      x: e.clientX,
      from: time.get(),
      v: 0,
      last: e.timeStamp,
      lastX: e.clientX,
      on: true,
      resume: playing || drag.current.resume,
    };
    pause();
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d.on) {
      return;
    }
    const dt = e.timeStamp - d.last;
    if (dt > 0) {
      d.v = 0.6 * d.v + 0.4 * ((e.clientX - d.lastX) / dt);
      d.last = e.timeStamp;
      d.lastX = e.clientX;
    }
    seek(d.from - (e.clientX - d.x) / PPS);
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    if (!d.on) {
      return;
    }
    d.on = false;
    const thrown = e.timeStamp - d.last > 90 ? 0 : (-d.v * 280) / PPS;
    const to = clamp(time.get() + thrown, 0, DURATION);
    leave(d.from, to);
    glideTo(to, () => {
      if (drag.current.resume) {
        drag.current.resume = false;
        play();
      }
    });
  };

  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 5, ArrowLeft: -1, ArrowDown: -5 }[
      e.key
    ];
    if (step) {
      e.preventDefault();
      seek(time.get() + step);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className={cn(CARD, "w-full max-w-[420px] overflow-hidden")}>
        {/* biome-ignore lint/a11y/useMediaCaption: public-domain reading */}
        <audio preload="metadata" ref={audio} src="/prototypes/alice.mp3" />
        <div className="flex gap-4 p-4 pb-0 sm:gap-5 sm:p-5 sm:pb-0">
          <Cover time={time} />
          <div className="flex min-w-0 flex-1 flex-col pt-1">
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
              Chapter 1 · Lewis Carroll
            </p>
            <div className="relative mt-1 h-[52px]">
              <AnimatePresence initial={false}>
                <motion.h3
                  animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                  className="absolute inset-x-0 text-balance font-semibold text-[19px] leading-[26px] tracking-tight"
                  exit={{ y: -10, opacity: 0, filter: "blur(3px)" }}
                  initial={{ y: 10, opacity: 0, filter: "blur(3px)" }}
                  key={part}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  {PARTS[part].title}
                </motion.h3>
              </AnimatePresence>
            </div>
            <div className="mt-auto flex items-center gap-2 pb-1">
              <button
                aria-label={playing ? "Pause" : "Play"}
                className={cn(
                  "flex size-11 items-center justify-center rounded-full bg-zinc-900 text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white",
                  FOCUS
                )}
                onClick={toggle}
                type="button"
              >
                <PlayGlyph playing={playing} />
              </button>
              <button
                aria-label={`Speed ${SPEEDS[speed]}x`}
                className={cn(
                  "h-11 min-w-14 rounded-full bg-zinc-100 px-3 font-medium text-[13px] tabular-nums transition-colors hover:bg-zinc-200 dark:bg-white/[0.08] dark:hover:bg-white/[0.13]",
                  FOCUS
                )}
                onClick={() => setSpeed((s) => (s + 1) % SPEEDS.length)}
                type="button"
              >
                {SPEEDS[speed]}×
              </button>
            </div>
          </div>
        </div>

        <div className="relative mt-5 flex h-8 items-center justify-center">
          <AnimatePresence initial={false} mode="popLayout">
            {back === null ? (
              <motion.span
                animate={{ opacity: 1, y: 0 }}
                className="font-medium text-[15px] tabular-nums"
                exit={{ opacity: 0, y: -8 }}
                initial={{ opacity: 0, y: 8 }}
                key="now"
                transition={{ duration: 0.2, ease: EASE }}
              >
                <Clock time={time} />
                <span className="text-zinc-500 dark:text-zinc-400">
                  {" "}
                  / {clock(DURATION)}
                </span>
              </motion.span>
            ) : (
              <motion.button
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "relative flex h-8 items-center gap-1.5 overflow-hidden rounded-full bg-zinc-100 pr-3.5 pl-3 font-medium text-[13px] tabular-nums transition-colors hover:bg-zinc-200 dark:bg-white/10 dark:hover:bg-white/15",
                  FOCUS
                )}
                exit={{ opacity: 0, y: -8 }}
                initial={{ opacity: 0, y: 8 }}
                key={`back-${back}`}
                onClick={() => {
                  jump(back);
                  setBack(null);
                }}
                transition={{ duration: 0.2, ease: EASE }}
                type="button"
              >
                <Undo2 aria-hidden className="size-3.5" />
                Back to {clock(back)}
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <div
          aria-label="Position"
          aria-valuemax={DURATION}
          aria-valuemin={0}
          aria-valuenow={second}
          aria-valuetext={`${clock(second)}, ${PARTS[part].title}`}
          className="relative h-[76px] cursor-grab touch-pan-y select-none overflow-hidden outline-none [mask-image:linear-gradient(90deg,transparent,black_18%,black_82%,transparent)] focus-visible:bg-zinc-50 active:cursor-grabbing dark:focus-visible:bg-white/[0.04]"
          onKeyDown={onKey}
          onPointerCancel={up}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          ref={ruler}
          role="slider"
          tabIndex={0}
        >
          <motion.div
            className="absolute top-2 left-0"
            style={{ x, marginLeft: width / 2 }}
          >
            {TICKS.map((i) => (
              <span key={i}>
                <span
                  className={cn(
                    "absolute top-0 w-0.5 origin-top -translate-x-1/2 rounded-full transition-colors duration-200",
                    i % 5 === 0 ? "h-9" : "h-6",
                    i <= second
                      ? "bg-zinc-900 dark:bg-zinc-100"
                      : "bg-zinc-300 dark:bg-zinc-600"
                  )}
                  ref={(el) => {
                    ticks.current[i] = el;
                  }}
                  style={{ left: i * PPS }}
                />
                {i % 10 === 0 && (
                  <span
                    className="absolute top-11 -translate-x-1/2 text-[11.5px] text-zinc-500 tabular-nums dark:text-zinc-400"
                    style={{ left: i * PPS }}
                  >
                    {clock(i)}
                  </span>
                )}
              </span>
            ))}
          </motion.div>
          <span
            aria-hidden
            className="pointer-events-none absolute top-0 left-1/2 h-[50px] w-[3px] -translate-x-1/2 rounded-full bg-orange-500"
          />
        </div>
      </div>
    </MotionConfig>
  );
}
