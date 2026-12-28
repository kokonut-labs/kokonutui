"use client";

/**
 * @author: @kokonutui
 * @description: AI State Loading
 * @version: 2.1.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronDown } from "lucide-react";
import { AnimatePresence, MotionConfig, motion, useInView } from "motion/react";
import {
  type ComponentProps,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type AgentStepStatus = "pending" | "running" | "done" | "error";

export interface AgentStep {
  id: string;
  label: string;
  status: AgentStepStatus;
  /** What the step has done so far. The running step shows the latest line. */
  detail?: string[];
}

/** `timeline` is a plain list with a rail, `dots` a card with a band of dots. */
export type AILoadingVariant = "timeline" | "dots";

interface AILoadingStateProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * The agent's steps, in order. Update them as work progresses. When
   * omitted, a demo run plays on a loop.
   */
  steps?: AgentStep[];
  /** Collapse the list once every step is done. Defaults to true. */
  collapseWhenDone?: boolean;
  /** How it looks. Defaults to `timeline`. */
  variant?: AILoadingVariant;
  className?: string;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** What both looks draw. */
interface Run {
  steps: AgentStep[];
  /** How long each finished step took, in ms. */
  times: Record<string, number>;
  /** Seconds since the run started. */
  seconds: number;
  isActive: boolean;
  isDone: boolean;
  isOpen: boolean;
  onToggle: () => void;
  /** Called when someone starts reading a step. */
  onRead: () => void;
}

const DEMO_STEPS: Omit<AgentStep, "status">[] = [
  {
    id: "search",
    label: "Looking for flights",
    detail: [
      "Seoul to Lisbon, 14 to 22 March",
      "Checking 38 airlines",
      "212 flights found",
    ],
  },
  {
    id: "compare",
    label: "Comparing prices",
    detail: [
      "Leaving out stops longer than 4 hours",
      "Adding a checked bag to each price",
      "Cheapest so far is $742",
    ],
  },
  {
    id: "seats",
    label: "Checking seats",
    detail: ["Aisle seats, together", "Two left in row 24"],
  },
  {
    id: "write",
    label: "Writing your options",
    detail: ["Three flights worth a look", "Best price first"],
  },
];

const DEMO_TICK_MS = 1050;
const DEMO_REST_MS = 6000;

interface DemoPosition {
  step: number;
  line: number;
}

const advanceDemo = ({ step, line }: DemoPosition): DemoPosition => {
  if (step >= DEMO_STEPS.length) {
    return { step: 0, line: 1 };
  }
  const lineCount = DEMO_STEPS[step].detail?.length ?? 0;
  return line < lineCount
    ? { step, line: line + 1 }
    : { step: step + 1, line: 1 };
};

/**
 * Goes through DEMO_STEPS a line at a time while on screen, then again,
 * unless someone is holding the finished run to read it.
 */
function useDemoRun(playing: boolean, held: boolean) {
  const [position, setPosition] = useState<DemoPosition>({ step: 0, line: 1 });

  useEffect(() => {
    const finished = position.step >= DEMO_STEPS.length;
    if (!playing || (finished && held)) {
      return;
    }
    const timer = setTimeout(
      () => setPosition(advanceDemo),
      finished ? DEMO_REST_MS : DEMO_TICK_MS
    );
    return () => clearTimeout(timer);
  }, [playing, held, position]);

  return DEMO_STEPS.map((step, i): AgentStep => {
    if (i < position.step) {
      return { ...step, status: "done" };
    }
    if (i === position.step) {
      return {
        ...step,
        status: "running",
        detail: step.detail?.slice(0, position.line),
      };
    }
    return { ...step, status: "pending" };
  });
}

const formatDuration = (seconds: number) =>
  seconds < 60
    ? `${seconds}s`
    : `${Math.floor(seconds / 60)}m ${(seconds % 60).toString().padStart(2, "0")}s`;

/**
 * Seconds since the run started. Freezes while nothing runs, and restarts
 * when a step runs again after the whole list was done.
 */
function useElapsed(active: boolean, done: boolean) {
  const [seconds, setSeconds] = useState(0);
  const startRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    if (done) {
      finishedRef.current = true;
    }
  }, [done]);

  useEffect(() => {
    if (!active) {
      return;
    }
    if (finishedRef.current) {
      finishedRef.current = false;
      startRef.current = null;
    }
    const start = startRef.current ?? Date.now();
    startRef.current = start;
    const tick = () => setSeconds(Math.floor((Date.now() - start) / 1000));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [active]);

  return seconds;
}

const formatStepTime = (ms: number) =>
  ms < 10_000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms / 1000)}s`;

/**
 * Times each step from when it starts running to when it ends, so callers
 * only pass statuses. A step back to pending clears its time, and one that
 * was already over when the list came in has none.
 */
function useStepTimes(steps: AgentStep[]) {
  const [times, setTimes] = useState<Record<string, number>>({});
  const startsRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const now = Date.now();
    const starts = startsRef.current;
    const finished: Record<string, number> = {};
    let changed = false;
    for (const step of steps) {
      if (step.status === "pending") {
        delete starts[step.id];
        changed ||= step.id in times;
        continue;
      }
      if (step.status === "running") {
        // Running again after it had ended: a new run, so time it afresh.
        if (step.id in times) {
          starts[step.id] = now;
          changed = true;
        }
        starts[step.id] ??= now;
      } else if (step.id in starts) {
        finished[step.id] = times[step.id] ?? now - starts[step.id];
        changed ||= !(step.id in times);
      }
    }
    if (changed) {
      setTimes(finished);
    }
  }, [steps, times]);

  return times;
}

/** The two lines at the top, for wherever the run is. */
function headline(steps: AgentStep[], seconds: number) {
  const failed = steps.find((step) => step.status === "error");
  const running = steps.find((step) => step.status === "running");
  if (failed) {
    return {
      title: `Stopped at: ${failed.label}`,
      note: failed.detail?.at(-1),
    };
  }
  if (running) {
    return { title: running.label, note: running.detail?.at(-1) };
  }
  if (steps.length > 0 && steps.every((step) => step.status === "done")) {
    const count = `${steps.length} ${steps.length === 1 ? "step" : "steps"}`;
    // A run that was already done when it mounted (an older message) was
    // never timed here, so it doesn't claim "Worked for 0s".
    return {
      title: seconds > 0 ? `Worked for ${formatDuration(seconds)}` : "Done",
      note: count,
    };
  }
  return { title: "Getting ready", note: undefined };
}

/* -------------------------------------------------------------- timeline */

const LINE_HEIGHT = 24;
const VISIBLE_LINES = 3;

function StepIcon({ status }: { status: AgentStepStatus }) {
  return (
    <span className="relative flex size-4 shrink-0 items-center justify-center">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ opacity: 1, filter: "blur(0px)" }}
          className="absolute inset-0 flex items-center justify-center"
          exit={{ opacity: 0, filter: "blur(2px)" }}
          initial={{ opacity: 0, filter: "blur(2px)" }}
          key={status}
          transition={{ duration: 0.18, ease: EASE_OUT }}
        >
          {status === "pending" && (
            <span className="size-1.5 rounded-full bg-zinc-300 dark:bg-zinc-600" />
          )}
          {status === "running" && (
            <svg
              aria-hidden="true"
              className="size-3.5 motion-safe:animate-spin"
              fill="none"
              style={{ animationDuration: "0.8s" }}
              viewBox="0 0 16 16"
            >
              <circle
                className="stroke-zinc-200 dark:stroke-zinc-700"
                cx="8"
                cy="8"
                r="6.25"
                strokeWidth="1.5"
              />
              <path
                className="stroke-emerald-600 dark:stroke-emerald-400"
                d="M8 1.75a6.25 6.25 0 0 1 6.25 6.25"
                strokeLinecap="round"
                strokeWidth="1.5"
              />
            </svg>
          )}
          {status === "done" && (
            <svg
              aria-hidden="true"
              className="size-3.5 text-emerald-700 dark:text-emerald-400"
              fill="none"
              viewBox="0 0 16 16"
            >
              {/* The check draws itself once, from the short stroke out. */}
              <motion.path
                animate={{ pathLength: 1 }}
                d="M3.5 8.5 6.5 11.5 12.5 4.5"
                initial={{ pathLength: 0 }}
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.75"
                transition={{ duration: 0.3, ease: EASE_OUT, delay: 0.05 }}
              />
            </svg>
          )}
          {status === "error" && (
            <svg
              aria-hidden="true"
              className="size-3.5 text-red-500"
              fill="none"
              viewBox="0 0 16 16"
            >
              <path
                d="M4.5 4.5l7 7m0-7-7 7"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.75"
              />
            </svg>
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The running step's latest log lines, scrolling up as new ones arrive. */
function StepLog({ lines }: { lines: string[] }) {
  const offset = Math.max(0, lines.length - VISIBLE_LINES);
  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden font-mono text-xs"
      style={{
        height: LINE_HEIGHT * Math.min(lines.length, VISIBLE_LINES),
        maskImage:
          lines.length > VISIBLE_LINES - 1
            ? "linear-gradient(to bottom, rgb(0 0 0 / 0.25), black 70%)"
            : undefined,
        WebkitMaskImage:
          lines.length > VISIBLE_LINES - 1
            ? "linear-gradient(to bottom, rgb(0 0 0 / 0.25), black 70%)"
            : undefined,
        transition: "height 240ms cubic-bezier(0.23, 1, 0.32, 1)",
      }}
    >
      <div
        className="transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        style={{ transform: `translateY(${-offset * LINE_HEIGHT}px)` }}
      >
        {lines.map((line, index) => (
          <motion.div
            animate={{ opacity: 1 }}
            className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400"
            initial={{ opacity: 0 }}
            key={`${index}-${line}`}
            style={{ height: LINE_HEIGHT }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
          >
            <span className="w-4 select-none text-right text-zinc-300 tabular-nums dark:text-zinc-600">
              {index + 1}
            </span>
            <span className="truncate" title={line}>
              {line}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// Same stylesheet as AI Text Loading, so the two share one copy on a page.
const WAVE_CSS = `
@keyframes kokonut-ai-wave { 50% { opacity: 0.3; } }
.kokonut-ai-wave { animation: kokonut-ai-wave 1.6s ease-in-out infinite both; }
@media (prefers-reduced-motion: reduce) { .kokonut-ai-wave { animation: none; } }
`;

/** A soft brightness wave through the running step's letters. */
function WaveText({ text }: { text: string }) {
  return (
    <>
      <style href="kokonut-ai-wave" precedence="default">
        {WAVE_CSS}
      </style>
      {Array.from(text).map((char, i) => (
        <span
          className="kokonut-ai-wave whitespace-pre"
          // biome-ignore lint/suspicious/noArrayIndexKey: letters of one fixed label, never reordered
          key={i}
          style={{ animationDelay: `${i * 0.05}s` }}
        >
          {char}
        </span>
      ))}
    </>
  );
}

const TIMELINE_COLORS: Record<AgentStepStatus, string> = {
  pending: "text-zinc-500 dark:text-zinc-400",
  running: "text-zinc-900 dark:text-zinc-100",
  done: "text-zinc-500 dark:text-zinc-400",
  error: "text-red-600 dark:text-red-400",
};

function TimelineRow({
  step,
  time,
  isLast,
}: {
  step: AgentStep;
  time: number | undefined;
  isLast: boolean;
}) {
  return (
    <li className="relative flex gap-3 pt-3.5">
      {/* The rail between icons fills in as each step completes. */}
      {!isLast && (
        <span
          aria-hidden="true"
          className="absolute top-[34px] bottom-[-10px] left-[7.5px] w-px overflow-hidden bg-zinc-200 dark:bg-zinc-800"
        >
          <span
            className={cn(
              "block h-full w-full origin-top bg-emerald-500/60 transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] dark:bg-emerald-400/50",
              step.status === "done" ? "scale-y-100" : "scale-y-0"
            )}
          />
        </span>
      )}
      <StepIcon status={step.status} />
      <div className="-mt-0.5 min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <p
            className={cn(
              "min-w-0 truncate text-sm transition-colors duration-200",
              TIMELINE_COLORS[step.status]
            )}
          >
            {step.status === "running" ? (
              <>
                <span className="sr-only">{step.label}</span>
                <span aria-hidden="true">
                  <WaveText text={step.label} />
                </span>
              </>
            ) : (
              step.label
            )}
          </p>
          {time !== undefined && (
            <motion.span
              animate={{ opacity: 1 }}
              className="ml-auto shrink-0 text-xs text-zinc-500 tabular-nums dark:text-zinc-400"
              initial={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
            >
              {formatStepTime(time)}
            </motion.span>
          )}
        </div>
        {step.status === "running" && step.detail?.length ? (
          <div className="mt-1">
            <StepLog lines={step.detail} />
          </div>
        ) : null}
      </div>
    </li>
  );
}

function Timeline({
  steps,
  times,
  seconds,
  isActive,
  isDone,
  isOpen,
  onToggle,
}: Run) {
  const listId = useId();
  const { title } = headline(steps, seconds);
  return (
    <div className="w-full max-w-sm">
      <button
        aria-controls={listId}
        aria-expanded={isOpen}
        className="group/header flex w-full items-center gap-2 rounded-md py-1 text-left font-medium text-sm text-zinc-600 outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-400/40 dark:text-zinc-300"
        onClick={onToggle}
        type="button"
      >
        {/* <output> has the implicit role="status", so the current step
            is announced as it changes. */}
        <output className="min-w-0 truncate" title={title}>
          {title}
        </output>
        {isActive && (
          <span className="text-zinc-500 tabular-nums dark:text-zinc-400">
            {formatDuration(seconds)}
          </span>
        )}
        {isDone && (
          <span className="text-zinc-500 dark:text-zinc-400">
            · {steps.length} {steps.length === 1 ? "step" : "steps"}
          </span>
        )}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "ml-auto size-4 text-zinc-400 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/header:text-zinc-600 dark:group-hover/header:text-zinc-300",
            isOpen && "rotate-180"
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.ol
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            id={listId}
            initial={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            {steps.map((step, i) => (
              <TimelineRow
                isLast={i === steps.length - 1}
                key={step.id}
                step={step}
                time={times[step.id]}
              />
            ))}
          </motion.ol>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ dots */

/** An 8 by 8 Bayer matrix: the order in which dots switch on. */
const BAYER = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36,
  14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23,
  61, 29, 53, 21,
];
const CELL = 4;
const DOT = 2.5;
const GAP = 3;
const FRAME_MS = 40;
/** How quickly the dots thin out, and how far past an end that reaches. */
const SOFTNESS = 2.2;
const EDGE = 0.23;

/** How full a step's part of the band is. Each line of its log adds some. */
const fullness = ({ status, detail }: AgentStep) => {
  if (status === "pending") {
    return 0;
  }
  return status === "running" ? 1 - 0.62 ** ((detail?.length ?? 0) + 1) : 1;
};

/** Slow hills that drift, so the front of the running step looks alive. */
const hills = (x: number, y: number, t: number) =>
  Math.sin(x * 0.21 - t * 1.9 + Math.sin(y * 0.4 + t) * 1.4) * 0.5 +
  Math.sin(x * 0.07 + y * 0.31 + t * 1.1) * 0.5;

interface Paint {
  steps: AgentStep[];
  levels: number[];
  time: number;
}

function paintBand(canvas: HTMLCanvasElement, { steps, levels, time }: Paint) {
  const context = canvas.getContext("2d");
  const { clientWidth: width, clientHeight: height } = canvas;
  if (!(context && width)) {
    return;
  }
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const pixels = [Math.round(width * ratio), Math.round(height * ratio)];
  if (canvas.width !== pixels[0] || canvas.height !== pixels[1]) {
    [canvas.width, canvas.height] = pixels;
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  // The colours come from classes, so they follow the theme.
  const ink = getComputedStyle(canvas);
  const colors: Record<AgentStepStatus, string> = {
    pending: ink.color,
    running: ink.color,
    done: ink.color,
    error: ink.outlineColor,
  };
  const columns = Math.floor(width / CELL);
  const rows = Math.floor(height / CELL);
  const each = columns / steps.length;

  steps.forEach((step, i) => {
    const from = Math.round(i * each);
    const wide =
      Math.round((i + 1) * each) - from - (i < steps.length - 1 ? GAP : 0);
    const running = step.status === "running";
    context.fillStyle = colors[step.status];
    for (let x = 0; x < wide; x++) {
      for (let y = 0; y < rows; y++) {
        // Full behind the front, thinning out ahead of it.
        const ahead = (x + 0.5) / wide - levels[i];
        const wave = running ? hills(x + from, y, time) * 0.16 : 0;
        const density = Math.min(1, Math.max(0, 0.5 - ahead * SOFTNESS + wave));
        const on = BAYER[(y % 8) * 8 + ((x + from) % 8)] / 64 < density;
        context.globalAlpha = on ? 1 : 0.16;
        context.beginPath();
        context.arc(
          (x + from) * CELL + CELL / 2,
          y * CELL + CELL / 2,
          on ? DOT / 2 : 0.8,
          0,
          Math.PI * 2
        );
        context.fill();
      }
    }
  });
  context.globalAlpha = 1;
}

/**
 * The run as one band of dots, a part for each step. The running part fills
 * with every line it logs, and closes up when the step is done.
 */
function Band({ steps }: { steps: AgentStep[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const inView = useInView(ref);
  const latest = useRef(steps);
  const levels = useRef<number[]>([]);

  useEffect(() => {
    latest.current = steps;
  }, [steps]);

  const busy = steps.some((step) => step.status === "running");

  // biome-ignore lint/correctness/useExhaustiveDependencies: a changed step starts the drawing again after it has come to rest
  useEffect(() => {
    const canvas = ref.current;
    if (!(canvas && inView)) {
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = 0;
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < FRAME_MS) {
        return;
      }
      last = now;
      const goals = latest.current.map((step) => fullness(step) * 1.46 - EDGE);
      let moving = false;
      levels.current = goals.map((goal, i) => {
        const level = levels.current[i] ?? -EDGE;
        if (still || Math.abs(goal - level) < 0.004) {
          return goal;
        }
        moving = true;
        return level + (goal - level) * 0.13;
      });
      paintBand(canvas, {
        steps: latest.current,
        levels: levels.current,
        time: still ? 0 : now / 1000,
      });
      if (still || !(moving || busy)) {
        cancelAnimationFrame(frame);
      }
    };
    frame = requestAnimationFrame(draw);
    // At rest, a new size or theme still needs a fresh drawing.
    const again = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const sizes = new ResizeObserver(again);
    sizes.observe(canvas);
    const theme = new MutationObserver(again);
    theme.observe(document.documentElement, { attributeFilter: ["class"] });
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      theme.disconnect();
    };
  }, [inView, busy, steps]);

  return (
    // biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas without tabindex takes no focus
    <canvas
      aria-hidden="true"
      // The outline is never drawn: it only carries the colour of a failure.
      className="block h-12 w-full text-blue-600 outline-0 outline-red-600 dark:text-blue-400 dark:outline-red-400"
      ref={ref}
    />
  );
}

const DOTS_COLORS: Record<AgentStepStatus, string> = {
  pending: "text-zinc-400 dark:text-zinc-500",
  running: "text-zinc-900 dark:text-zinc-100",
  done: "text-zinc-600 dark:text-zinc-400",
  error: "text-red-600 dark:text-red-400",
};

function DotsRow({
  step,
  time,
  open,
  onToggle,
}: {
  step: AgentStep;
  time: number | undefined;
  open: boolean;
  onToggle: () => void;
}) {
  const id = useId();
  const over = step.status === "done" || step.status === "error";
  const canOpen = over && Boolean(step.detail?.length);
  return (
    <li>
      <button
        aria-controls={canOpen ? id : undefined}
        aria-expanded={canOpen ? open : undefined}
        className={cn(
          "flex h-10 w-full items-center gap-3 rounded-xl px-3 text-left text-[14px] transition-colors duration-150",
          "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-inset dark:focus-visible:ring-white/70",
          canOpen &&
            "hover:bg-zinc-100/80 active:bg-zinc-200/60 dark:active:bg-white/[0.09] dark:hover:bg-white/[0.05]",
          DOTS_COLORS[step.status]
        )}
        disabled={!canOpen}
        onClick={onToggle}
        type="button"
      >
        <span className="min-w-0 flex-1 truncate">{step.label}</span>
        <span className="sr-only">{step.status}</span>
        {time !== undefined && over && (
          <motion.span
            animate={{ opacity: 1, filter: "blur(0px)" }}
            className="shrink-0 text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400"
            initial={{ opacity: 0, filter: "blur(3px)" }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            {formatStepTime(time)}
          </motion.span>
        )}
      </button>
      <AnimatePresence initial={false}>
        {canOpen && open && (
          <motion.ul
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            id={id}
            initial={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
          >
            {step.detail?.map((line, i) => (
              <li
                className="px-3 pb-1.5 text-[13px] text-zinc-500 leading-5 last:pb-3 dark:text-zinc-400"
                // biome-ignore lint/suspicious/noArrayIndexKey: a finished log, in order
                key={i}
              >
                {line}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  );
}

/** One line that gives way to the next, upwards. */
function Line({ text, className }: { text: string; className?: string }) {
  return (
    <span className={cn("relative grid overflow-hidden", className)}>
      <AnimatePresence initial={false}>
        <motion.span
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          className="truncate [grid-area:1/1]"
          exit={{ opacity: 0, y: -10, filter: "blur(3px)" }}
          initial={{ opacity: 0, y: 10, filter: "blur(3px)" }}
          key={text}
          title={text}
          transition={{ duration: 0.28, ease: EASE_OUT }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The steps, one open at a time. Folding the list away closes it. */
function DotsList({
  steps,
  times,
  onRead,
}: Pick<Run, "steps" | "times" | "onRead">) {
  const [shown, setShown] = useState<string | null>(null);
  return (
    <ol>
      {steps.map((step) => (
        <DotsRow
          key={step.id}
          onToggle={() => {
            onRead();
            setShown(shown === step.id ? null : step.id);
          }}
          open={shown === step.id}
          step={step}
          time={times[step.id]}
        />
      ))}
    </ol>
  );
}

function Dots({
  steps,
  times,
  seconds,
  isActive,
  isOpen,
  onToggle,
  onRead,
}: Run) {
  const listId = useId();
  const { title, note } = headline(steps, seconds);
  return (
    <div className="w-full max-w-[420px] rounded-[28px] bg-white p-2 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]">
      <button
        aria-controls={listId}
        aria-expanded={isOpen}
        className="group/header block w-full rounded-[20px] px-3 pt-2.5 pb-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-inset dark:focus-visible:ring-white/70"
        onClick={onToggle}
        type="button"
      >
        <span className="flex items-center gap-3">
          {/* <output> has the implicit role="status", so the current
              step is announced as it changes. */}
          <output className="min-w-0 flex-1">
            <Line
              className="font-medium text-[17px] text-zinc-900 leading-6 tracking-[-0.01em] dark:text-zinc-100"
              text={title}
            />
          </output>
          {isActive && (
            <span className="shrink-0 text-[14px] text-zinc-500 tabular-nums dark:text-zinc-400">
              {formatDuration(seconds)}
            </span>
          )}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 text-zinc-400 transition-[rotate,color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/header:text-zinc-700 dark:text-zinc-500 dark:group-hover/header:text-zinc-200",
              isOpen && "rotate-180"
            )}
            strokeWidth={1.75}
          />
        </span>
        <Line
          className="mt-0.5 h-5 text-[14px] text-zinc-500 leading-5 dark:text-zinc-400"
          text={note ?? ""}
        />
        <span className="mt-4 block">
          <Band steps={steps} />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            id={listId}
            initial={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
          >
            <DotsList onRead={onRead} steps={steps} times={times} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AILoadingState({
  steps: stepsProp,
  collapseWhenDone = true,
  variant = "timeline",
  className,
  ref,
  ...props
}: AILoadingStateProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const inView = useInView(rootRef as RefObject<HTMLElement | null>);
  // Someone reading the steps stops the demo from starting over.
  const [held, setHeld] = useState(false);
  const demoSteps = useDemoRun(stepsProp === undefined && inView, held);
  const steps = stepsProp ?? demoSteps;

  const isActive = steps.some((step) => step.status === "running");
  const isDone =
    steps.length > 0 && steps.every((step) => step.status === "done");
  const seconds = useElapsed(isActive, isDone);
  const times = useStepTimes(steps);

  // Open while working; folds away once everything is done, until the user
  // opens it again.
  // Synced during render rather than in an effect, so a list that mounts
  // already done starts folded instead of playing a collapse.
  const shouldCollapse = isDone && collapseWhenDone;
  const [isOpen, setIsOpen] = useState(!shouldCollapse);
  const [wasCollapsed, setWasCollapsed] = useState(shouldCollapse);
  if (wasCollapsed !== shouldCollapse) {
    setWasCollapsed(shouldCollapse);
    setIsOpen(!shouldCollapse);
  }

  const Look = variant === "dots" ? Dots : Timeline;

  return (
    <div
      {...props}
      className={cn("flex w-full items-center justify-center", className)}
      ref={rootRef}
    >
      <MotionConfig reducedMotion="user">
        <Look
          isActive={isActive}
          isDone={isDone}
          isOpen={isOpen}
          onRead={() => setHeld(true)}
          onToggle={() => {
            setHeld(isDone && !isOpen);
            setIsOpen(!isOpen);
          }}
          seconds={seconds}
          steps={steps}
          times={times}
        />
      </MotionConfig>
    </div>
  );
}
