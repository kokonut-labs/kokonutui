"use client";

/**
 * @author: @dorianbaffier
 * @description: Audio Player
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  AnimatePresence,
  animate,
  MotionConfig,
  type MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface AudioSentence {
  text: string;
  /** The second it starts being read. */
  start: number;
}

export interface AudioPlayerProps
  extends Omit<ComponentProps<"article">, "children" | "title"> {
  src?: string;
  title?: string;
  /** The text being read, one list of sentences per paragraph. */
  paragraphs?: AudioSentence[][];
  /** Seconds. Read from the file; pass it to show the length before it loads. */
  duration?: number;
  onPlayingChange?: (playing: boolean) => void;
}

const DEMO_SRC = "https://kokonutui.com/media/a-week-without-headphones.mp3";
const DEMO_DURATION = 30.88;
const DEMO_PARAGRAPHS: AudioSentence[][] = [
  [
    { start: 0.15, text: "For a week I walked to work without headphones." },
    { start: 3.17, text: "I wanted to know what I was covering up." },
  ],
  [
    { start: 6.42, text: "The first morning was mostly traffic." },
    {
      start: 9.32,
      text: "By Wednesday I could tell the bakery was open from half a street away, because the door sticks and somebody always kicks it.",
    },
  ],
  [
    { start: 17.64, text: "Nothing dramatic happened." },
    {
      start: 19.76,
      text: "I just started arriving with a clear head, and with something small to tell people.",
    },
  ],
  [
    { start: 25.09, text: "The headphones are back in the drawer now." },
    { start: 28.09, text: "I still take them on trains." },
  ],
];

const SPEEDS = [1, 1.25, 1.5, 2];
const STEPS: Record<string, number> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};
/** From a paragraph's edge to the middle of its first or last line, in px. */
const HALF_LINE = 13;
/** The pause before the next paragraph, in seconds. */
const BREATH = 0.6;
const BUTTON = 36;
/** The text's left edge, `pl-13` in px. */
const INDENT = 52;
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-zinc-100 dark:focus-visible:ring-offset-zinc-900";

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds + 0.02));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const spoken = (seconds: number) =>
  seconds < 60
    ? `${Math.round(seconds)} seconds`
    : `${Math.round(seconds / 60)} min`;

type Point = [time: number, y: number];

// Reads one axis of a list of points off the other.
function along(points: Point[], value: number, from: 0 | 1) {
  const to = from === 0 ? 1 : 0;
  if (points.length === 0) {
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
  return (points.at(-1) as Point)[to];
}

/** Play and pause as one shape: the triangle's halves part into bars. */
function PlayGlyph({ playing }: { playing: boolean }) {
  const paths = playing
    ? [
        "M6 4.6 L10 4.6 L10 19.4 L6 19.4 Z",
        "M14 4.6 L18 4.6 L18 19.4 L14 19.4 Z",
      ]
    : [
        "M7 4.2 L13 7.9 L13 16.1 L7 19.8 Z",
        "M12.8 7.8 L19.6 12 L19.6 12 L12.8 16.2 Z",
      ];
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="currentColor"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      {["left", "right"].map((side, i) => (
        <path
          className="transition-[d] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
          d={paths[i]}
          key={side}
          style={{ d: `path("${paths[i]}")` } as never}
        />
      ))}
    </svg>
  );
}

/** Plays the file and reports its time every frame as a motion value. */
function useAudio(
  ref: RefObject<HTMLAudioElement | null>,
  known: number,
  speed: number
) {
  const time = useMotionValue(0);
  const [duration, setDuration] = useState(known);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    let frame = 0;
    const tick = () => {
      if (!el.seeking) {
        time.set(el.currentTime);
      }
      frame = requestAnimationFrame(tick);
    };
    const onLength = () => {
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setDuration(el.duration);
      }
    };
    const onPlay = () => {
      setPlaying(true);
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(tick);
    };
    const onPause = () => {
      setPlaying(false);
      cancelAnimationFrame(frame);
    };
    // The file can be ready before React is.
    onLength();
    el.addEventListener("durationchange", onLength);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("durationchange", onLength);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
    };
  }, [ref, time]);

  useEffect(() => {
    if (ref.current) {
      ref.current.playbackRate = speed;
    }
  }, [ref, speed]);

  const seek = (to: number) => {
    const next = clamp(to, 0, Math.max(0, duration - 0.05));
    time.stop();
    time.set(next);
    if (ref.current) {
      ref.current.currentTime = next;
    }
  };

  return { time, duration, playing, seek };
}

/** Where each paragraph starts and ends on the page, against when it is read. */
function usePoints(
  body: RefObject<HTMLElement | null>,
  paragraphs: AudioSentence[][],
  duration: number
) {
  const [points, setPoints] = useState<Point[]>([]);
  useLayoutEffect(() => {
    const el = body.current;
    if (!el) {
      return;
    }
    const read = () => {
      const rows = [...el.querySelectorAll("p")];
      setPoints(
        rows.flatMap((row, i): Point[] => {
          const from = paragraphs[i]?.[0]?.start;
          if (from === undefined) {
            return [];
          }
          const until = paragraphs[i + 1]?.[0]?.start ?? duration;
          const last = row.offsetTop + row.offsetHeight - HALF_LINE;
          return [
            [from, row.offsetTop + HALF_LINE],
            [Math.max(from, until - BREATH), last],
          ];
        })
      );
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, [body, paragraphs, duration]);
  return points;
}

function SpeedButton({ speed, onNext }: { speed: number; onNext: () => void }) {
  return (
    <button
      aria-label={`Speed ${speed}x`}
      className={cn(
        "relative h-7 rounded-full bg-zinc-100 px-2.5 font-medium text-[12px] text-zinc-900 transition-colors after:absolute after:-inset-2 hover:bg-zinc-200 dark:bg-white/10 dark:text-zinc-100 dark:hover:bg-white/15",
        FOCUS
      )}
      onClick={onNext}
      type="button"
    >
      {speed}×
    </button>
  );
}

function Text({
  paragraphs,
  active,
}: {
  paragraphs: AudioSentence[][];
  /** The sentence being read. `null` before and after, when nothing dims. */
  active: AudioSentence | null | undefined;
}) {
  return (
    <div className="space-y-4 pl-13">
      {paragraphs.map((group) => (
        <p
          className="text-pretty text-[15px] leading-[26px]"
          key={group[0]?.start}
        >
          {group.map((sentence) => (
            <span
              className={cn(
                "transition-colors duration-300",
                active === null || active === sentence
                  ? "text-zinc-900 dark:text-zinc-50"
                  : "text-zinc-500 dark:text-zinc-400"
              )}
              key={sentence.start}
            >
              {sentence.text}{" "}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}

/** The play button. It leaves the title, then rides beside the spoken line. */
function Rider({
  live,
  ended,
  playing,
  points,
  time,
  duration,
  onPress,
  onStep,
  onTime,
}: {
  live: boolean;
  ended: boolean;
  playing: boolean;
  points: Point[];
  time: MotionValue<number>;
  duration: number;
  onPress: () => void;
  /** Moves by a sentence. */
  onStep: (step: number) => void;
  onTime: (seconds: number) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ y: number; from: number; moved: boolean } | null>(null);
  const y = useTransform(time, (t) => along(points, t, 0) - BUTTON / 2);
  const label = ended ? "Listen again" : "Listen";
  const length = duration > 0 && !ended ? spoken(duration) : "";
  const rest = {
    // Under the title, in line with the text.
    x: INDENT,
    y: -((points[0]?.[1] ?? 0) + 34),
    width: 52 + label.length * 7 + (length ? 8 + length.length * 7 : 0),
  };

  const onKey = (e: KeyboardEvent) => {
    const step = STEPS[e.key];
    if (step && live) {
      e.preventDefault();
      onStep(step);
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
      onTime(along(points, d.from + e.clientY - d.y, 1));
    }
  };

  return (
    <motion.div
      className="absolute top-0 left-0 z-10"
      // Shown once the text has been measured, so it never jumps.
      style={{ y, visibility: points.length > 0 ? "visible" : "hidden" }}
    >
      <motion.button
        animate={live ? { x: 0, y: 0, width: BUTTON } : rest}
        aria-label={
          live
            ? `${playing ? "Pause" : "Play"}. Arrow keys move by sentence`
            : `${label} ${length}`.trim()
        }
        className={cn(
          "relative flex h-9 items-center overflow-hidden whitespace-nowrap rounded-full bg-orange-600 font-medium text-[13px] text-white transition-colors hover:bg-orange-700",
          live && "cursor-grab touch-none active:cursor-grabbing",
          FOCUS
        )}
        initial={false}
        onClick={() => {
          if (!drag.current?.moved) {
            onPress();
          }
          drag.current = null;
        }}
        onKeyDown={onKey}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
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
          <PlayGlyph playing={playing && !dragging} />
        </span>
        <span
          className={cn("transition-opacity duration-150", live && "opacity-0")}
        >
          {label}
          {length && (
            <span className="pl-2 text-white/80 tabular-nums">{length}</span>
          )}
        </span>
      </motion.button>
    </motion.div>
  );
}

/** Listen to an article: the play button rides beside the line being read. */
export default function AudioPlayer({
  src = DEMO_SRC,
  title = "A week without headphones",
  paragraphs = DEMO_PARAGRAPHS,
  duration: known = src === DEMO_SRC ? DEMO_DURATION : 0,
  onPlayingChange,
  className,
  ref,
  ...props
}: AudioPlayerProps) {
  const root = useRef<HTMLElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const body = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);

  const [speed, setSpeed] = useState(0);
  const { time, duration, playing, seek } = useAudio(
    audio,
    known,
    SPEEDS[speed]
  );
  const points = usePoints(body, paragraphs, duration);
  const readout = useTransform(time, clock);
  const [started, setStarted] = useState(false);
  const [ended, setEnded] = useState(false);
  const [line, setLine] = useState(-1);
  const sentences = useMemo(() => paragraphs.flat(), [paragraphs]);
  const live = started && !ended;

  const notify = useRef(onPlayingChange);
  notify.current = onPlayingChange;
  useEffect(() => {
    if (started) {
      notify.current?.(playing);
    }
  }, [playing, started]);

  useMotionValueEvent(time, "change", (t) =>
    setLine(sentences.filter((s) => s.start <= t + 0.05).length - 1)
  );

  const top = points[0]?.[1] ?? 0;
  const bottom = points.at(-1)?.[1] ?? 0;
  const fill = useTransform(time, (t) =>
    bottom > top ? (along(points, t, 0) - top) / (bottom - top) : 0
  );

  const press = () => {
    const el = audio.current;
    if (!el) {
      return;
    }
    if (live && playing) {
      el.pause();
      return;
    }
    if (!live) {
      setStarted(true);
      setEnded(false);
      seek(0);
    }
    el.play().catch(() => undefined);
  };

  return (
    <MotionConfig reducedMotion="user">
      <article
        {...props}
        className={cn(
          "w-full max-w-lg rounded-3xl bg-white px-5 pt-7 pb-8 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] sm:px-8 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
          className
        )}
        ref={root}
      >
        {/* biome-ignore lint/a11y/useMediaCaption: the text on the page is the transcript */}
        <audio
          onEnded={() => {
            setEnded(true);
            // Rides back up to the title.
            animate(time, 0, { duration: 0.6, ease: [0.23, 1, 0.32, 1] });
          }}
          preload="metadata"
          ref={audio}
          src={src}
        />
        <header className="pl-13">
          <h3 className="text-balance font-semibold text-[22px] leading-tight tracking-tight">
            {title}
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
                    <motion.span className="text-zinc-900 dark:text-zinc-100">
                      {readout}
                    </motion.span>{" "}
                    / {clock(Math.round(duration))}
                  </span>
                  <SpeedButton
                    onNext={() => setSpeed((v) => (v + 1) % SPEEDS.length)}
                    speed={SPEEDS[speed]}
                  />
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

          <Rider
            duration={duration}
            ended={ended}
            live={live}
            onPress={press}
            onStep={(step) =>
              seek(sentences[clamp(line + step, 0, sentences.length - 1)].start)
            }
            onTime={seek}
            playing={playing}
            points={points}
            time={time}
          />

          <Text
            active={live ? sentences[line] : null}
            paragraphs={paragraphs}
          />
        </div>
      </article>
    </MotionConfig>
  );
}
