"use client";

/**
 * @author: @kokonutui
 * @description: AI Thinking Mark
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type ThinkingState =
  | "listening"
  | "thinking"
  | "searching"
  | "writing"
  | "done";

export interface ThinkingMarkProps
  extends Omit<ComponentProps<"svg">, "children"> {
  state: ThinkingState;
  /** Size in px. The line keeps its weight from 16 to 160. */
  size?: number;
  /** Stops the drawing, for a mark nobody is looking at. */
  paused?: boolean;
}

export interface AIThinkingMarkProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** What the assistant is doing now. A demo run plays when omitted. */
  state?: ThinkingState;
  /** Called when someone picks a state from the row. */
  onStateChange?: (state: ThinkingState) => void;
  /** The words next to the mark, per state. */
  labels?: Partial<Record<ThinkingState, string>>;
}

type Point = readonly [number, number];

const TAU = Math.PI * 2;
const POINTS = 120;
const MORPH_MS = 620;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

const STATES: ThinkingState[] = [
  "listening",
  "thinking",
  "searching",
  "writing",
  "done",
];

const LABELS: Record<ThinkingState, string> = {
  listening: "Listening",
  thinking: "Thinking it through",
  searching: "Searching 12 pages",
  writing: "Writing the answer",
  done: "Done in 8 seconds",
};

const TINT: Record<ThinkingState, string> = {
  listening: "text-orange-600 dark:text-orange-500",
  thinking: "text-zinc-900 dark:text-zinc-100",
  searching: "text-blue-600 dark:text-blue-400",
  writing: "text-zinc-900 dark:text-zinc-100",
  done: "text-emerald-600 dark:text-emerald-400",
};

const DEMO_MS: Record<ThinkingState, number> = {
  listening: 2400,
  thinking: 3200,
  searching: 3000,
  writing: 3400,
  done: 2200,
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const easeOut = (t: number) => 1 - (1 - t) ** 4;
const easeIn = (t: number) => t ** 2.4;

/** Where the check turns, along the line. */
const TURN = 0.36;
/** How much of the line is the glass. The rest is its handle. */
const GLASS = 0.8;

/**
 * Every state is the same line in a 24 px box: `t` runs along it from 0 to 1,
 * `s` is the time in seconds. Nothing is added or removed between two states,
 * so one can always pour into the next.
 */
const SHAPES: Record<ThinkingState, (t: number, s: number) => Point> = {
  listening: (t, s) => {
    const loud = 0.62 + 0.24 * Math.sin(s * 3.1) + 0.14 * Math.sin(s * 7.3);
    const swell = Math.sin(Math.PI * t) ** 1.5;
    return [
      mix(2.5, 21.5, t),
      12 + 7 * loud * swell * Math.sin(t * TAU * 2.25 - s * 6.5),
    ];
  },
  thinking: (t, s) => {
    // A knot with three loops. It turns, and its loops breathe.
    const a = t * TAU;
    const loop = 1.95 + 0.25 * Math.sin(s * 1.7);
    const x = Math.sin(a) + loop * Math.sin(2 * a);
    const y = Math.cos(a) - loop * Math.cos(2 * a);
    const turn = s * 0.9;
    const k = 2.95;
    return [
      12 + k * (x * Math.cos(turn) - y * Math.sin(turn)),
      12 + k * (x * Math.sin(turn) + y * Math.cos(turn)),
    ];
  },
  searching: (t, s) => {
    const dx = 1.7 * Math.sin(s * 2.4);
    const dy = 1.3 * Math.sin(s * 4.8);
    const cx = 10.2 + dx;
    const cy = 10.2 + dy;
    const r = 5.7;
    if (t < GLASS) {
      const a = Math.PI / 4 + (t / GLASS) * TAU;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    }
    const far = r + ((t - GLASS) / (1 - GLASS)) * 6;
    return [cx + far * Math.SQRT1_2, cy + far * Math.SQRT1_2];
  },
  writing: (t, s) => {
    // The pen runs to the end of the line, then the ink follows it out.
    const beat = (s % 1.9) / 1.9;
    const head = 1 - easeIn(1 - clamp(beat / 0.55));
    const tail = easeIn(clamp((beat - 0.5) / 0.5));
    const at = mix(tail, head, t);
    const a = at * TAU * 2.5;
    return [mix(4.5, 19.5, at) - 2.6 * Math.sin(a), 12 + 4.6 * Math.cos(a)];
  },
  done: (t) =>
    t < TURN
      ? [mix(4.6, 9.8, t / TURN), mix(12.6, 17.8, t / TURN)]
      : [
          mix(9.8, 19.6, (t - TURN) / (1 - TURN)),
          mix(17.8, 6.8, (t - TURN) / (1 - TURN)),
        ],
};

/** The moment each state is drawn at when it can't move. */
const STILL: Record<ThinkingState, number> = {
  listening: 0.25,
  thinking: 0,
  searching: 0,
  writing: 0.98,
  done: 0,
};

const outline = (state: ThinkingState, s: number): Point[] =>
  Array.from({ length: POINTS }, (_, i) => SHAPES[state](i / (POINTS - 1), s));

const toPath = (points: readonly Point[]) =>
  points
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`)
    .join("");

/** One line that is redrawn as what the assistant does changes. */
export function ThinkingMark({
  state,
  size = 20,
  paused = false,
  className,
  ...props
}: ThinkingMarkProps) {
  const still = useReducedMotion() ?? false;
  const path = useRef<SVGPathElement>(null);
  const drawn = useRef<Point[] | null>(null);
  // Only the first shape comes from React. Every later one is drawn below.
  const [first] = useState(() => toPath(outline(state, STILL[state])));

  useEffect(() => {
    const el = path.current;
    if (!el) {
      return;
    }
    if (still || paused) {
      drawn.current = outline(state, STILL[state]);
      el.setAttribute("d", toPath(drawn.current));
      return;
    }
    const from = drawn.current;
    const begin = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      const age = Math.max(0, now - begin);
      const target = outline(state, STILL[state] + age / 1000);
      // The start of the line moves first and the rest is pulled after it.
      const points =
        from && age < MORPH_MS
          ? target.map(([x, y], i): Point => {
              const late = (i / POINTS) * 0.35;
              const k = easeOut(clamp((age / MORPH_MS - late) / 0.65));
              return [mix(from[i][0], x, k), mix(from[i][1], y, k)];
            })
          : target;
      drawn.current = points;
      el.setAttribute("d", toPath(points));
      // The check is the last thing drawn, so the loop can end with it.
      if (state !== "done" || age < MORPH_MS) {
        id = requestAnimationFrame(tick);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [state, still, paused]);

  return (
    <svg
      aria-hidden="true"
      className={cn(
        "shrink-0 transition-colors duration-300",
        TINT[state],
        className
      )}
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
      {...props}
    >
      <path
        d={first}
        ref={path}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={size > 48 ? 1.35 : 1.75}
      />
    </svg>
  );
}

/** Plays a run from the first word to the answer, until someone picks. */
function useDemoRun(playing: boolean) {
  const [state, setState] = useState<ThinkingState>("listening");
  const [picked, setPicked] = useState(false);
  useEffect(() => {
    if (!playing || picked) {
      return;
    }
    const next = STATES[(STATES.indexOf(state) + 1) % STATES.length];
    const id = setTimeout(() => setState(next), DEMO_MS[state]);
    return () => clearTimeout(id);
  }, [playing, picked, state]);
  const pick = (next: ThinkingState) => {
    setPicked(true);
    setState(next);
  };
  return { state, pick };
}

export default function AIThinkingMark({
  state: stateProp,
  onStateChange,
  labels,
  className,
  ...props
}: AIThinkingMarkProps) {
  const root = useRef<HTMLDivElement>(null);
  const seen = useInView(root);
  const demo = useDemoRun(seen && !stateProp);
  const state = stateProp ?? demo.state;
  const text = { ...LABELS, ...labels };

  const pick = (next: ThinkingState) => {
    if (!stateProp) {
      demo.pick(next);
    }
    onStateChange?.(next);
  };

  return (
    <div
      {...props}
      className={cn(
        "flex w-full max-w-[420px] flex-col items-center rounded-[28px] bg-white p-3 pt-10 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
        className
      )}
      ref={root}
    >
      <ThinkingMark paused={!seen} size={136} state={state} />

      <output className="mt-6 grid h-7 place-items-center text-center">
        <AnimatePresence initial={false}>
          <motion.span
            animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
            className="col-start-1 row-start-1 whitespace-nowrap font-medium text-[17px] text-zinc-900 tabular-nums tracking-[-0.01em] dark:text-zinc-100"
            exit={{ opacity: 0, filter: "blur(3px)", y: -6 }}
            initial={{ opacity: 0, filter: "blur(3px)", y: 6 }}
            key={state}
            transition={{ duration: 0.26, ease: EASE_OUT }}
          >
            {text[state]}
          </motion.span>
        </AnimatePresence>
      </output>

      <div className="mt-9 grid w-full grid-cols-5 gap-1">
        {STATES.map((name) => (
          <button
            aria-pressed={name === state}
            className={cn(
              "flex flex-col items-center gap-2 rounded-2xl py-3 text-[11px] text-zinc-500 capitalize transition-colors duration-150 hover:bg-zinc-50 hover:text-zinc-900 aria-pressed:bg-zinc-100 aria-pressed:text-zinc-900 sm:text-[12px] dark:text-zinc-400 dark:aria-pressed:bg-white/[0.08] dark:aria-pressed:text-zinc-100 dark:hover:bg-white/[0.04] dark:hover:text-zinc-100",
              FOCUS
            )}
            key={name}
            onClick={() => pick(name)}
            type="button"
          >
            <ThinkingMark
              className={
                name === state ? undefined : "text-current dark:text-current"
              }
              paused={!seen || name !== state}
              size={20}
              state={name}
            />
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
