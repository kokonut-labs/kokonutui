"use client";

import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  Clock,
  clamp,
  clock,
  EASE,
  Face,
  FOCUS,
  PlayGlyph,
  useMedia,
} from "./lib";

const DURATION = 11.82;
const SPEEDS = [1, 1.5, 2];
const PEAKS = [
  0.35, 0.68, 0.63, 0.15, 0.08, 0.68, 0.76, 0.49, 0.44, 0.29, 0.7, 0.53, 0.76,
  0.42, 0.14, 0.08, 1, 0.81, 0.42, 0.28, 0.53, 0.31, 0.47, 0.13, 0.55, 0.79,
  0.61, 0.55, 0.35, 0.09, 0.69, 0.76, 0.62, 0.65, 0.57, 0.2, 0.08, 0.79, 0.43,
  0.48, 0.39, 0.1,
];
const TEXT =
  "Hey, it’s me. I just got off the train, so I’m about ten minutes away. Can you order for me if you get there first? Same thing as last time. Oh, and save me the window seat. Okay, see you soon!";
const PITCH = 5;
const TALL = 32;

/** A voice note whose bars rise under the finger, like a lens. */
export default function AudioVoiceNote() {
  const audio = useRef<HTMLAudioElement>(null);
  const wave = useRef<HTMLDivElement>(null);
  const bars = useRef<(HTMLSpanElement | null)[]>([]);
  const lens = useRef({ x: 0, power: 0, goal: 0 });
  const { time, playing, ended, seek, play, pause, toggle } = useMedia(
    audio,
    DURATION
  );
  const [heard, setHeard] = useState(false);
  const [open, setOpen] = useState(false);
  const [speed, setSpeed] = useState(0);
  const [dragging, setDragging] = useState(false);
  const resume = useRef(false);

  useEffect(() => {
    if (audio.current) {
      audio.current.playbackRate = SPEEDS[speed];
    }
  }, [speed]);

  useEffect(() => {
    if (ended) {
      const id = setTimeout(() => seek(0), 350);
      return () => clearTimeout(id);
    }
  }, [ended, seek]);

  // Bars are written straight to the DOM; nothing re-renders while it plays.
  useEffect(() => {
    let frame = 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = () => {
      const wide = wave.current?.offsetWidth ?? 0;
      const l = lens.current;
      l.power += (l.goal - l.power) * 0.22;
      const head = (time.get() / DURATION) * PEAKS.length;
      bars.current.forEach((bar, i) => {
        if (!bar) {
          return;
        }
        const near = Math.exp(
          -(((i + 0.5) * (wide / PEAKS.length) - l.x) ** 2) / 420
        );
        const beat =
          playing && !still ? Math.exp(-((i + 0.5 - head) ** 2) / 5) * 0.28 : 0;
        const rest = 0.14 + PEAKS[i] * 0.62;
        const h = Math.min(1, rest * (1 + beat) + near * l.power * 0.42);
        bar.style.transform = `scaleY(${h.toFixed(3)})`;
        const fill = clamp(head - i, 0, 1) * 100;
        bar.style.setProperty("--fill", `${fill.toFixed(0)}%`);
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [time, playing]);

  const follow = (e: PointerEvent) => {
    const rect = wave.current?.getBoundingClientRect();
    if (!rect) {
      return 0;
    }
    lens.current.x = clamp(e.clientX - rect.left, 0, rect.width);
    return (lens.current.x / rect.width) * DURATION;
  };

  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[
      e.key
    ];
    if (step) {
      e.preventDefault();
      seek(time.get() + step);
    }
  };

  const drop = () => {
    lens.current.goal = 0;
    setDragging(false);
    if (resume.current) {
      resume.current = false;
      play();
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex w-full max-w-[380px] flex-col gap-2 text-[14.5px] leading-snug">
        {/* biome-ignore lint/a11y/useMediaCaption: the transcript is one tap away */}
        <audio
          preload="metadata"
          ref={audio}
          src="/prototypes/voice-note.mp3"
        />
        <p className="max-w-[78%] self-end text-pretty rounded-[20px] rounded-br-md bg-zinc-900 px-4 py-2.5 text-white dark:bg-zinc-100 dark:text-zinc-900">
          Table’s at one. How far are you?
        </p>
        <div className="flex max-w-full items-end gap-2 self-start">
          <Face className="mb-0.5" name="Sofia" size={28} />
          <div className="w-[322px] min-w-0 rounded-[24px] rounded-bl-md bg-zinc-100 p-2 dark:bg-zinc-800">
            <div className="flex items-center gap-2.5">
              <button
                aria-label={playing ? "Pause voice note" : "Play voice note"}
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white transition-colors hover:bg-emerald-700",
                  FOCUS,
                  "ring-offset-zinc-100 dark:ring-offset-zinc-800"
                )}
                onClick={() => {
                  setHeard(true);
                  toggle();
                }}
                type="button"
              >
                <PlayGlyph playing={playing || dragging} />
              </button>
              <div
                aria-label="Voice note position"
                aria-valuemax={Math.round(DURATION)}
                aria-valuemin={0}
                aria-valuenow={0}
                className="flex h-11 min-w-0 flex-1 cursor-pointer touch-none justify-between items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
                onKeyDown={onKey}
                onPointerCancel={drop}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  resume.current = playing;
                  pause();
                  setHeard(true);
                  setDragging(true);
                  lens.current.goal = 1;
                  seek(follow(e));
                }}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") {
                    follow(e);
                    lens.current.goal = 0.7;
                  }
                }}
                onPointerLeave={() => {
                  if (!dragging) {
                    lens.current.goal = 0;
                  }
                }}
                onPointerMove={(e) => {
                  const t = follow(e);
                  if (dragging) {
                    seek(t);
                  }
                }}
                onPointerUp={drop}
                ref={wave}
                role="slider"
                style={{ maxWidth: PEAKS.length * PITCH }}
                tabIndex={0}
              >
                {PEAKS.map((peak, i) => (
                  <span
                    aria-hidden
                    className="w-[3px] shrink-0 max-[430px]:w-[2.5px] rounded-full [--off:var(--color-zinc-400)] [--on:var(--color-emerald-600)] dark:[--off:var(--color-zinc-600)] dark:[--on:var(--color-emerald-400)]"
                    // biome-ignore lint/suspicious/noArrayIndexKey: bars never move
                    key={i}
                    ref={(el) => {
                      bars.current[i] = el;
                    }}
                    style={{
                      height: TALL + 10,
                      transform: `scaleY(${0.14 + peak * 0.62})`,
                      background:
                        "linear-gradient(90deg, var(--on) var(--fill, 0%), var(--off) var(--fill, 0%))",
                    }}
                  />
                ))}
              </div>
              <div className="relative mr-1 flex h-7 w-11 shrink-0 items-center justify-center overflow-hidden text-[12.5px]">
                <AnimatePresence initial={false} mode="popLayout">
                  {playing || dragging ? (
                    <motion.button
                      animate={{ y: 0, opacity: 1 }}
                      aria-label={`Speed ${SPEEDS[speed]}x`}
                      className="h-7 w-full rounded-full bg-white font-medium text-zinc-900 tabular-nums outline-none transition-colors hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-inset dark:bg-white/10 dark:text-zinc-100 dark:hover:bg-white/15"
                      exit={{ y: 14, opacity: 0 }}
                      initial={{ y: 14, opacity: 0 }}
                      key="speed"
                      onClick={() => setSpeed((s) => (s + 1) % SPEEDS.length)}
                      transition={{ duration: 0.2, ease: EASE }}
                      type="button"
                    >
                      {SPEEDS[speed]}×
                    </motion.button>
                  ) : (
                    <motion.span
                      animate={{ y: 0, opacity: 1 }}
                      className="flex items-center gap-1.5 text-zinc-500 tabular-nums dark:text-zinc-400"
                      exit={{ y: -14, opacity: 0 }}
                      initial={{ y: -14, opacity: 0 }}
                      key="length"
                      transition={{ duration: 0.2, ease: EASE }}
                    >
                      {clock(Math.round(DURATION))}
                      {!heard && (
                        <span className="size-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400">
                          <span className="sr-only">Not played yet</span>
                        </span>
                      )}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>
            <div
              className={cn(
                "grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
              )}
              inert={!open}
            >
              <div className="overflow-hidden">
                <p
                  className={cn(
                    "text-pretty px-2.5 pt-2 text-[14px] text-zinc-700 transition-opacity duration-200 dark:text-zinc-300",
                    open ? "opacity-100 delay-75" : "opacity-0"
                  )}
                  style={{ contain: "inline-size", width: "100%" }}
                >
                  {TEXT}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1 pr-2 pl-2.5 text-[12.5px] text-zinc-500 dark:text-zinc-400">
              <button
                aria-expanded={open}
                className="relative rounded font-medium outline-none transition-colors after:absolute after:-inset-2 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 dark:hover:text-zinc-100"
                onClick={() => setOpen((o) => !o)}
                type="button"
              >
                {open ? "Hide text" : "Show as text"}
              </button>
              <Clock
                className={cn(
                  "transition-opacity duration-200",
                  playing || dragging ? "opacity-100" : "opacity-0"
                )}
                time={time}
              />
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
