"use client";

/**
 * @author: @dorianbaffier
 * @description: Pomodoro Timer
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Pause, Play, RotateCcw } from "lucide-react";
import {
  animate,
  type MotionValue,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const TICKS = 120;
const TICK_IDS = Array.from({ length: TICKS }, (_, i) => i);
const SIZE = 320;
/** Where the ticks start, from the middle. */
const INNER = 118;
const LIT = 15;
const UNLIT = 8;
const KEY_STEPS: Record<string, number> = {
  ArrowUp: 1,
  ArrowRight: 1,
  ArrowDown: -1,
  ArrowLeft: -1,
  PageUp: 5,
  PageDown: -5,
};
const BUTTON =
  "relative inline-flex h-11 items-center justify-center gap-1.5 rounded-full font-medium text-[14px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-40";

const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));

/** A soft bump, 1 at the center and gone a few ticks away. */
const bump = (distance: number, width: number) =>
  Math.exp(-(distance ** 2) / width);

function clock(seconds: number) {
  const whole = Math.ceil(seconds);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(whole / 60))}:${pad(whole % 60)}`;
}

interface DigitProps {
  digit: number;
  up: boolean;
  delay: number;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

function Face({ n, position }: { n: number; position: MotionValue<number> }) {
  const y = useTransform(position, (p) => {
    const offset = mod(n - p, 10);
    return `${(offset > 5 ? offset - 10 : offset) * 1.45}em`;
  });
  return (
    <motion.span
      className="absolute inset-[0.2em_0.08em] text-center"
      style={{ y }}
    >
      {n}
    </motion.span>
  );
}

/** One wheel of ten digits. It always turns the way the time is going. */
function Digit({ digit, up, delay }: DigitProps) {
  const position = useMotionValue(digit);
  const target = useRef(digit);
  const reduced = useReducedMotion();

  useEffect(() => {
    let step = digit - mod(target.current, 10);
    if (up && step < 0) {
      step += 10;
    } else if (!up && step > 0) {
      step -= 10;
    }
    target.current += step;
    // Also true after a turn was cut short, so it picks up where it stopped.
    if (position.get() === target.current) {
      return;
    }
    if (reduced) {
      position.set(target.current);
      return;
    }
    const run = animate(position, target.current, {
      type: "spring",
      visualDuration: 0.5,
      bounce: 0.12,
      delay,
    });
    return () => run.stop();
  }, [digit, up, delay, position, reduced]);

  return (
    <span
      className="relative -mx-[0.08em] -my-[0.2em] inline-block px-[0.08em] py-[0.2em] tabular-nums"
      style={{
        // A mask keeps the digits on the text's baseline; overflow would not.
        maskImage:
          "linear-gradient(to bottom, transparent, #000 0.24em, #000 calc(100% - 0.24em), transparent)",
      }}
    >
      <span className="invisible">0</span>
      {DIGITS.map((n) => (
        <Face key={n} n={n} position={position} />
      ))}
    </span>
  );
}

function RollingClock({ time, up }: { time: string; up: boolean }) {
  const chars = [...time];
  return (
    <span aria-hidden="true" className="inline-flex">
      {chars.map((char, i) => {
        const place = chars.length - i;
        return char === ":" ? (
          <span key={place}>:</span>
        ) : (
          <Digit
            delay={(place - 1) * 0.018}
            digit={Number(char)}
            key={place}
            up={up}
          />
        );
      })}
    </span>
  );
}

interface DialState {
  /** The tick the hand points at. */
  hand: number;
  held: boolean;
  /** Where the ripple is, from 0 to 1, or null when nothing runs. */
  ripple: number | null;
}

/** How long tick `i` wants to be. */
function tickLength(i: number, { hand, held, ripple }: DialState) {
  const lit = i < hand;
  const apart = Math.abs(i - hand);
  const gap = Math.min(apart, TICKS - apart);
  // The ticks round the hand stand up, taller while it is being dragged.
  const swell = held ? bump(gap, 26) * 17 : bump(gap, 9) * 8;
  // While it runs, a small ripple walks down the time that is left.
  const wave =
    lit && ripple !== null ? bump(i - (1 - ripple) * (hand + 14), 12) * 5 : 0;
  return (lit ? LIT : UNLIT) + swell + wave;
}

/** Where the pointer is round the dial, from 0 at the top to 1. */
function turnOf(event: ReactPointerEvent<HTMLElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  const angle = Math.atan2(
    event.clientX - (box.left + box.width / 2),
    box.top + box.height / 2 - event.clientY
  );
  return (angle / (2 * Math.PI) + 1) % 1;
}

/** Counts `seconds` down while `running`, by the clock on the wall. */
function useCountdown(start: number, onEnd?: () => void) {
  const [left, setLeft] = useState(start);
  const [running, setRunning] = useState(false);
  const exact = useRef(start);
  const ended = useRef(onEnd);

  useEffect(() => {
    ended.current = onEnd;
  });

  useEffect(() => {
    if (!running) {
      return;
    }
    const end = Date.now() + exact.current * 1000;
    const timer = setInterval(() => {
      exact.current = Math.max(0, (end - Date.now()) / 1000);
      setLeft(Math.ceil(exact.current));
      if (exact.current === 0) {
        setRunning(false);
        ended.current?.();
      }
    }, 100);
    return () => clearInterval(timer);
  }, [running]);

  const set = (seconds: number) => {
    exact.current = seconds;
    setLeft(seconds);
  };
  return { left, running, setRunning, exact, set };
}

export interface PomodoroTimerProps
  extends Omit<ComponentProps<"div">, "children" | "color"> {
  /** Minutes on the dial to begin with. */
  defaultMinutes?: number;
  /** Minutes in one full turn of the dial. */
  maxMinutes?: number;
  /** The line under the time while it runs. */
  label?: string;
  /** Color of the time that is left. */
  color?: string;
  /** Runs when someone sets the dial, with the minutes they chose. */
  onValueChange?: (minutes: number) => void;
  /** Runs when the time is up. */
  onEnd?: () => void;
}

/**
 * A focus timer you set by dragging round the dial. The ticks near the hand
 * stand up under your finger, and while it runs a ripple walks along the
 * minutes that are left.
 */
export default function PomodoroTimer({
  defaultMinutes = 25,
  maxMinutes = 60,
  label = "Deep work",
  color = "#ff5a1f",
  onValueChange,
  onEnd,
  className,
  style,
  ref,
  ...props
}: PomodoroTimerProps) {
  const root = useRef<HTMLDivElement>(null);
  const ticks = useRef<(SVGLineElement | null)[]>([]);
  const lengths = useRef<number[]>([]);
  const chosen = useRef(defaultMinutes);
  const drag = useRef<{ last: number; turn: number } | null>(null);
  const [held, setHeld] = useState(false);
  const [up, setUp] = useState(false);
  const { left, running, setRunning, exact, set } = useCountdown(
    defaultMinutes * 60,
    onEnd
  );
  const inView = useInView(root);
  const reduced = useReducedMotion();
  const done = left === 0;
  const startHand = (defaultMinutes / maxMinutes) * TICKS;
  useImperativeHandle(ref, () => root.current as HTMLDivElement);

  const setMinutes = (minutes: number) => {
    const next = clamp(Math.round(minutes), 0, maxMinutes);
    setRunning(false);
    setUp(next * 60 > exact.current);
    set(next * 60);
    if (next !== chosen.current) {
      chosen.current = next;
      onValueChange?.(next);
    }
  };
  const toggle = () => {
    setUp(false);
    setRunning((was) => !was && exact.current > 0);
  };

  useAnimationFrame((time, ms) => {
    if (!inView) {
      return;
    }
    const state: DialState = {
      hand: (exact.current / (maxMinutes * 60)) * TICKS,
      held,
      ripple: running && !reduced ? ((time / 1000) % 4) / 4 : null,
    };
    const follow = reduced ? 1 : 1 - Math.exp((-Math.min(ms, 50) / 1000) * 20);
    ticks.current.forEach((tick, i) => {
      const want = tickLength(i, state);
      const was = lengths.current[i] ?? want;
      const now = was + (want - was) * follow;
      if (!tick || (Math.abs(now - was) < 0.005 && lengths.current[i])) {
        return;
      }
      lengths.current[i] = now;
      tick.setAttribute("y2", (-(INNER + now)).toFixed(2));
      tick.dataset.lit = String(i < state.hand);
    });
  });

  const onKeyDown = (event: ReactKeyboardEvent) => {
    const step = KEY_STEPS[event.key];
    if (step) {
      event.preventDefault();
      setMinutes(Math.ceil(exact.current / 60) + step);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setMinutes(event.key === "Home" ? 0 : maxMinutes);
    } else if (event.key === " ") {
      event.preventDefault();
      toggle();
    }
  };
  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const turn = turnOf(event);
    drag.current = { last: turn, turn };
    setHeld(true);
    setMinutes(turn * maxMinutes);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const now = drag.current;
    if (!now) {
      return;
    }
    const turn = turnOf(event);
    const step = turn - now.last;
    // Crossing the top goes on turning; it never jumps from full to empty.
    now.turn += step - Math.round(step);
    now.last = turn;
    setMinutes(clamp(now.turn, 0, 1) * maxMinutes);
  };

  let caption = running ? label : "Drag to set";
  if (done) {
    caption = "Time is up";
  }

  return (
    <div
      {...props}
      className={cn("flex flex-col items-center gap-6", className)}
      ref={root}
      style={{ "--tick": color, ...style } as CSSProperties}
    >
      <div className="relative w-[320px] max-w-[82vw]">
        <div
          aria-label="Minutes"
          aria-valuemax={maxMinutes}
          aria-valuemin={0}
          aria-valuenow={Math.ceil(left / 60)}
          aria-valuetext={`${Math.ceil(left / 60)} minutes`}
          className={cn(
            "touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:focus-visible:ring-white/40",
            held ? "cursor-grabbing" : "cursor-grab"
          )}
          onKeyDown={onKeyDown}
          onLostPointerCapture={() => {
            drag.current = null;
            setHeld(false);
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          role="slider"
          tabIndex={0}
        >
          <svg
            aria-hidden="true"
            className="block w-full"
            viewBox={`${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`}
          >
            {TICK_IDS.map((i) => (
              <line
                className="stroke-zinc-300 transition-[stroke] duration-200 data-[lit=true]:stroke-(--tick) dark:stroke-zinc-700 dark:data-[lit=true]:stroke-(--tick)"
                data-lit={i < startHand}
                key={i}
                ref={(line) => {
                  ticks.current[i] = line;
                }}
                strokeLinecap="round"
                strokeWidth="2.6"
                transform={`rotate(${(i / TICKS) * 360})`}
                x1="0"
                x2="0"
                y1={-INNER}
                y2={-(INNER + (i < startHand ? LIT : UNLIT))}
              />
            ))}
          </svg>
        </div>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="sr-only" role="timer">
            {clock(left)}
          </span>
          <span className="font-semibold text-[56px] text-zinc-900 leading-none tracking-[-0.045em] dark:text-white">
            <RollingClock time={clock(left)} up={up} />
          </span>
          <span
            aria-live="polite"
            className="mt-2 text-[14px] text-zinc-500 dark:text-zinc-400"
          >
            {caption}
          </span>
        </div>
      </div>
      <div className="flex gap-2">
        <button
          className={cn(
            BUTTON,
            "w-32 bg-zinc-900 text-white hover:bg-zinc-700 focus-visible:ring-white/50 dark:bg-white dark:text-zinc-900 dark:focus-visible:ring-zinc-900/50 dark:hover:bg-zinc-200"
          )}
          disabled={done}
          onClick={toggle}
          type="button"
        >
          {running ? (
            <Pause aria-hidden="true" className="size-4 fill-current" />
          ) : (
            <Play aria-hidden="true" className="size-4 fill-current" />
          )}
          {running ? "Pause" : "Start"}
        </button>
        <button
          aria-label="Reset"
          className={cn(
            BUTTON,
            "w-11 bg-zinc-100 text-zinc-800 hover:bg-zinc-200/80 focus-visible:ring-zinc-900/40 dark:bg-zinc-800 dark:text-zinc-100 dark:focus-visible:ring-white/50 dark:hover:bg-zinc-700"
          )}
          onClick={() => setMinutes(chosen.current || defaultMinutes)}
          type="button"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}
