"use client";

/**
 * @author: @kokonutui
 * @description: AI Code Run
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { RotateCcw } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useId,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface CodeRunBar {
  label: string;
  value: number;
}

/**
 * Where the run is: the model `writing` the code, the code `running`, then
 * `done` or `error`. Matches a code tool's part going from input-streaming
 * to input-available to output-available or output-error.
 */
export type CodeRunStatus = "writing" | "running" | "done" | "error";

export interface AICodeRunProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The user's message, drawn as a bubble. Only the demo draws one by default. */
  prompt?: string;
  /** What the assistant says before the code. */
  message?: string;
  filename?: string;
  /** The script. While `writing`, pass it as it streams in. */
  code?: string;
  /** What the script prints, or the error when it fails. */
  stdout?: string;
  /** What the chart says, in one short line over it. */
  headline?: string;
  /** The chart the script draws, shown once it's done. */
  bars?: CodeRunBar[];
  /** The reply under the run, shown once it's done. */
  answer?: ReactNode;
  /**
   * Pass it to drive the card from your run; leave it out and the code
   * plays through line by line on `lineMs`.
   */
  status?: CodeRunStatus;
  /** The line running now, from 1, while `running`. */
  activeLine?: number;
  /** How long the run took, in seconds, shown once it's done. */
  duration?: number;
  /** Shows Run again once the run is over. The demo replays by itself. */
  onRunAgain?: () => void;
  /** Demo only: how long each line takes, in ms. */
  lineMs?: number;
  className?: string;
}

/** A 4×4 Bayer matrix: the order in which pixels switch on as density rises. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** An inline SVG of 1-bit pixels, used as a mask so any background color shows through. */
function pixelMask(
  columns: number,
  rows: number,
  densityAt: (row: number) => number,
  cell: number
): CSSProperties {
  let rects = "";
  for (let y = 0; y < rows; y++) {
    const on = Math.round(densityAt(y) * 16);
    for (let x = 0; x < columns; x++) {
      if (BAYER[(y % 4) * 4 + (x % 4)] < on) {
        rects += `<rect x='${x}' y='${y}' width='1' height='1'/>`;
      }
    }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${columns}' height='${rows}' shape-rendering='crispEdges'>${rects}</svg>`;
  const image = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const size = `${columns * cell}px ${rows * cell}px`;
  return {
    maskImage: image,
    WebkitMaskImage: image,
    maskSize: size,
    WebkitMaskSize: size,
    maskPosition: "left bottom",
    WebkitMaskPosition: "left bottom",
  };
}

const BAR_CELL = 2;
/** The tallest bar in px, so every bar's ramp can match its height. */
const PLOT_HEIGHT = 128;
const barMasks = new Map<number, CSSProperties>();
/** Sparse at the top, solid at the base, sized to the bar. */
const barRows = (share: number) =>
  Math.max(4, Math.round((share * PLOT_HEIGHT) / BAR_CELL));

/**
 * An ease-out that lands on whole dither bands, so a bar builds up in
 * pixel steps instead of sliding.
 */
const pixelEase = (rows: number) => {
  // One step per 4x4 dither tile, so each step adds a whole band.
  const steps = Math.max(3, Math.round(rows / 4));
  return (t: number) => Math.round((1 - (1 - t) ** 3) * steps) / steps;
};

function barDither(share: number) {
  const rows = barRows(share);
  let mask = barMasks.get(rows);
  if (!mask) {
    mask = pixelMask(
      4,
      rows,
      (row) => 0.12 + (row / (rows - 1)) * 0.88,
      BAR_CELL
    );
    barMasks.set(rows, mask);
  }
  return mask;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const LINE_HEIGHT = 22;

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 dark:focus-visible:ring-white/70";
/** Comments, strings, keywords, numbers and calls, in that order. */
const TOKEN =
  /(#.*$)|(f?"[^"]*"|f?'[^']*')|\b(import|from|as|def|return|for|in|if|else|with|lambda|None|True|False)\b|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_]\w*)(?=\()/g;

const DEMO_CODE = `import pandas as pd

sales = pd.read_csv("coffee.csv")
cups = sales.groupby("weekday")["cups"].mean()
best = cups.idxmax()

print(f"{best}: {cups[best]:.0f} cups")
cups.plot.bar()`;

const DEMO_BARS: CodeRunBar[] = [
  { label: "Mon", value: 212 },
  { label: "Tue", value: 198 },
  { label: "Wed", value: 236 },
  { label: "Thu", value: 251 },
  { label: "Fri", value: 318 },
  { label: "Sat", value: 402 },
  { label: "Sun", value: 344 },
];

const DEMO_ANSWER =
  "Friday to Sunday makes more than half of your week, so that's where a second barista pays off. Tuesday is the quiet one, a good day to close early.";

/** Splits a line of Python into coloured spans. */
const highlight = (line: string): ReactNode[] => {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) {
      out.push(line.slice(last, at));
    }
    let tone = "text-blue-600 dark:text-blue-400";
    if (m[1]) {
      tone = "text-zinc-500 dark:text-zinc-400";
    } else if (m[2]) {
      tone = "text-emerald-700 dark:text-emerald-400";
    } else if (m[3]) {
      tone = "text-violet-600 dark:text-violet-400";
    } else if (m[4]) {
      tone = "text-rose-700 dark:text-rose-400";
    }
    out.push(
      <span className={tone} key={at}>
        {m[0]}
      </span>
    );
    last = at + m[0].length;
  }
  if (last < line.length) {
    out.push(line.slice(last));
  }
  return out;
};

const DEMO = {
  prompt: "Which day do we sell the most coffee?",
  message: "Let me work it out from your sales file.",
  filename: "coffee.py",
  stdout: "Saturday: 402 cups",
  headline: "Saturday, 402 cups",
};

/** Plays the code line by line, as the demo and for code with no status. */
function usePlayback(lines: string[], lineMs: number, active: boolean) {
  /** Lines that actually run; blank ones are skipped. */
  const steps = lines.flatMap((l, i) => (l.trim() ? [i] : []));
  const [run, setRun] = useState(0);
  const [step, setStep] = useState(0);
  const finished = step >= steps.length;

  // biome-ignore lint/correctness/useExhaustiveDependencies: run restarts the effect
  useEffect(() => {
    if (finished || !active) {
      return;
    }
    const t = setTimeout(() => setStep((s) => s + 1), lineMs);
    return () => clearTimeout(t);
  }, [step, finished, lineMs, run, active]);

  /** stdout shows once the print line has run. */
  const printAt = lines.findIndex((l) => l.trimStart().startsWith("print"));
  const current = finished ? -1 : steps[step];
  return {
    run,
    status: (finished ? "done" : "running") as CodeRunStatus,
    current,
    ranUpTo: (i: number) => steps.includes(i) && steps.indexOf(i) < step,
    printed: finished || (printAt >= 0 && current > printAt),
    seconds: (steps.length * lineMs) / 1000,
    again: () => {
      setStep(0);
      setRun((r) => r + 1);
    },
  };
}

/** What the card shows: the demo's content only when it's the demo. */
function shownContent(
  props: Pick<
    AICodeRunProps,
    | "prompt"
    | "message"
    | "filename"
    | "stdout"
    | "headline"
    | "bars"
    | "answer"
  >,
  isDemo: boolean
) {
  if (isDemo) {
    return {
      prompt: props.prompt ?? DEMO.prompt,
      message: props.message ?? DEMO.message,
      filename: props.filename ?? DEMO.filename,
      stdout: props.stdout ?? DEMO.stdout,
      headline: props.headline ?? DEMO.headline,
      bars: props.bars ?? DEMO_BARS,
      answer: props.answer ?? DEMO_ANSWER,
    };
  }
  return {
    ...props,
    filename: props.filename ?? "script.py",
    bars: props.bars ?? [],
  };
}

/** The card's state from props, in the same shape playback gives. */
function drivenView(
  status: CodeRunStatus,
  activeLine: number | undefined,
  stdout: string | undefined,
  hasBars: boolean
) {
  // A failed run keeps its marker on the line that failed.
  const marked = status === "running" || status === "error";
  const current = marked && activeLine !== undefined ? activeLine - 1 : -1;
  return {
    current,
    ranUpTo: (i: number) => !marked || current < 0 || i < current,
    // A script that only plots prints nothing.
    printed: Boolean(stdout) || (status === "done" && hasBars),
  };
}

type View = "code" | "result";

export default function AICodeRun({
  prompt,
  message,
  filename,
  code,
  stdout,
  headline,
  bars,
  answer,
  status: statusProp,
  activeLine,
  duration,
  onRunAgain,
  lineMs = 420,
  className,
  ...props
}: AICodeRunProps) {
  const driven = statusProp !== undefined;
  const isDemo = !driven && code === undefined;
  const shown = shownContent(
    { prompt, message, filename, stdout, headline, bars, answer },
    isDemo
  );
  const lines = (code ?? (isDemo ? DEMO_CODE : "")).split("\n");
  const playback = usePlayback(lines, lineMs, !driven);
  const status = statusProp ?? playback.status;
  const run = playback.run;
  const view = driven
    ? drivenView(status, activeLine, shown.stdout, shown.bars.length > 0)
    : playback;
  const { again, seconds } = driven
    ? { again: onRunAgain, seconds: duration }
    : playback;
  const finished = status === "done" || status === "error";
  const charted = shown.bars.length > 0;
  const ready = status === "done" && charted;
  // The chart takes over from the code once it's there, unless they went
  // back to the code.
  const [picked, setPicked] = useState<View | null>(null);
  const face: View = ready ? (picked ?? "result") : "code";

  return (
    <MotionConfig reducedMotion="user">
      <div
        data-state={status}
        {...props}
        className={cn(
          "mx-auto flex w-full max-w-[480px] flex-col gap-4",
          className
        )}
      >
        {shown.prompt ? (
          <p className="max-w-[85%] self-end text-pretty rounded-[20px] bg-zinc-100 px-4 py-2.5 text-[15px] text-zinc-950 leading-5 dark:bg-zinc-800 dark:text-white">
            {shown.prompt}
          </p>
        ) : null}
        {shown.message ? (
          <p className="text-pretty text-[15px] text-zinc-950 leading-6 dark:text-white">
            {shown.message}
          </p>
        ) : null}

        <div className="overflow-hidden rounded-[28px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]">
          <div className="flex h-14 items-center gap-2 pr-3 pl-5 text-[14px] text-zinc-500 dark:text-zinc-400">
            <StatusLabel seconds={seconds} status={status} />
            <span className="ml-auto flex items-center gap-1">
              {finished && again ? (
                <button
                  aria-label="Run again"
                  className={cn(
                    "relative flex size-8 items-center justify-center rounded-full text-zinc-500 transition-colors duration-150 after:absolute after:-inset-1 hover:bg-zinc-950/[0.05] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.07] dark:hover:text-white",
                    FOCUS
                  )}
                  onClick={() => {
                    setPicked(null);
                    again();
                  }}
                  type="button"
                >
                  <RotateCcw aria-hidden="true" className="size-4" />
                </button>
              ) : null}
              {charted ? (
                <Tabs disabled={!ready} onPick={setPicked} view={face} />
              ) : null}
            </span>
          </div>

          {/* Both sides share one cell, so the card keeps its height as the
            code turns into the chart. */}
          <div className="grid">
            <Side on={face === "code"}>
              <Code
                current={view.current}
                filename={shown.filename}
                lines={lines}
                ran={(i) => finished || view.ranUpTo(i)}
                status={status}
              />
              <Printed
                failed={status === "error"}
                // A chart says it better, unless the run failed.
                text={
                  view.printed && !(charted && status !== "error")
                    ? shown.stdout
                    : undefined
                }
              />
            </Side>
            {charted ? (
              <Side on={face === "result"}>
                <Chart
                  bars={shown.bars}
                  drawn={ready}
                  headline={shown.headline ?? shown.stdout}
                  key={run}
                />
              </Side>
            ) : null}
          </div>
        </div>

        <Answer on={finished}>{shown.answer}</Answer>
        <Announcement seconds={seconds} status={status} text={shown.stdout} />
      </div>
    </MotionConfig>
  );
}

/** The reply. Its place is kept while the code runs, so nothing jumps. */
function Answer({ on, children }: { on: boolean; children: ReactNode }) {
  return children ? (
    <motion.div
      animate={
        on
          ? { opacity: 1, filter: "blur(0px)", y: 0 }
          : { opacity: 0, filter: "blur(4px)", y: 4 }
      }
      aria-hidden={!on}
      className="text-pretty text-[15px] text-zinc-950 leading-6 dark:text-white"
      initial={false}
      transition={{
        duration: on ? 0.4 : 0.12,
        ease: EASE_OUT,
        delay: on ? 0.8 : 0,
      }}
    >
      {children}
    </motion.div>
  ) : null;
}

/** One side of the card. The one that's off stays mounted, for its height. */
function Side({ on, children }: { on: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        "min-w-0 transition-[opacity,filter] [grid-area:1/1]",
        on
          ? "opacity-100 delay-75 duration-300"
          : "pointer-events-none opacity-0 blur-[3px] duration-150"
      )}
      inert={!on}
    >
      {children}
    </div>
  );
}

function Tabs({
  view,
  disabled,
  onPick,
}: {
  view: View;
  disabled: boolean;
  onPick: (view: View) => void;
}) {
  const id = useId();
  return (
    <span
      className={cn(
        "flex rounded-full bg-zinc-100 p-0.5 transition-opacity duration-200 dark:bg-zinc-800",
        disabled && "opacity-50"
      )}
    >
      {(["result", "code"] as const).map((option) => (
        <button
          aria-pressed={view === option}
          className={cn(
            "relative h-8 rounded-full px-3 text-[14px] capitalize transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-1",
            view === option
              ? "text-zinc-950 dark:text-white"
              : "text-zinc-500 enabled:hover:text-zinc-950 dark:text-zinc-400 dark:enabled:hover:text-white",
            FOCUS
          )}
          disabled={disabled}
          key={option}
          onClick={() => onPick(option)}
          type="button"
        >
          {view === option ? (
            <motion.span
              className="absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.12)] dark:bg-zinc-600"
              layoutId={`${id}-tab`}
              transition={{ duration: 0.24, ease: EASE_OUT }}
            />
          ) : null}
          <span className="relative">{option}</span>
        </button>
      ))}
    </span>
  );
}

function Code({
  lines,
  filename,
  current,
  status,
  ran,
}: {
  lines: string[];
  filename?: string;
  current: number;
  status: CodeRunStatus;
  ran: (index: number) => boolean;
}) {
  return (
    <div className="pb-4">
      <p
        className="truncate px-5 pb-2 font-mono text-[13px] text-zinc-500 dark:text-zinc-400"
        title={filename}
      >
        {filename}
      </p>
      <pre className="relative overflow-x-auto font-mono text-[13px] leading-[22px] [scrollbar-width:none]">
        {/* One marker that slides between lines, on transform only. */}
        <motion.span
          animate={{
            y: Math.max(current, 0) * LINE_HEIGHT,
            opacity: current >= 0 ? 1 : 0,
          }}
          aria-hidden="true"
          className={cn(
            "absolute inset-x-2 top-0 h-[22px] rounded-[7px]",
            status === "error" ? "bg-rose-500/[0.12]" : "bg-violet-500/[0.12]"
          )}
          initial={false}
          transition={{ duration: 0.18, ease: EASE_OUT }}
        />
        <code className="relative block min-w-max">
          {lines.map((line, i) => (
            <span
              className="flex pr-5 pl-2"
              // biome-ignore lint/suspicious/noArrayIndexKey: lines are a fixed, ordered list
              key={i}
            >
              <span
                className={cn(
                  "w-8 shrink-0 select-none pr-3 text-right tabular-nums transition-colors duration-200",
                  lineTone(i === current, status)
                )}
              >
                {i + 1}
              </span>
              <span
                className={cn(
                  "whitespace-pre text-zinc-800 transition-opacity duration-200 dark:text-zinc-200",
                  !ran(i) && i !== current && "opacity-60"
                )}
              >
                {highlight(line)}
                {line ? "" : " "}
              </span>
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

/** What the script printed, when there is no chart to say it. */
function Printed({ text, failed }: { text?: string; failed: boolean }) {
  return text ? (
    <p
      className={cn(
        "whitespace-pre-wrap border-zinc-950/[0.06] border-t px-5 py-4 font-mono text-[13px] leading-5 dark:border-white/[0.08]",
        failed
          ? "text-rose-600 dark:text-rose-400"
          : "text-zinc-700 dark:text-zinc-300"
      )}
    >
      {text}
    </p>
  ) : null;
}

/** The run in words, for screen readers. */
function Announcement({
  status,
  seconds,
  text,
}: {
  status: CodeRunStatus;
  seconds?: number;
  text?: string;
}) {
  const said = statusText(status, seconds);
  const finished = status === "done" || status === "error";
  return (
    <p aria-live="polite" className="sr-only">
      {finished && text ? `${said}. ${text}` : said}
    </p>
  );
}

/** The line number's colour: marked lines take the run's colour. */
const lineTone = (marked: boolean, status: CodeRunStatus) => {
  if (!marked) {
    return "text-zinc-300 dark:text-zinc-600";
  }
  return status === "error"
    ? "text-rose-600 dark:text-rose-400"
    : "text-violet-600 dark:text-violet-400";
};

const statusText = (status: CodeRunStatus, seconds?: number) => {
  if (status === "writing") {
    return "Writing";
  }
  if (status === "running") {
    return "Running";
  }
  if (status === "error") {
    return "Failed";
  }
  return seconds === undefined ? "Ran" : `Ran in ${seconds.toFixed(1)}s`;
};

function StatusLabel({
  status,
  seconds,
}: {
  status: CodeRunStatus;
  seconds?: number;
}) {
  const tone = {
    writing: "bg-zinc-400 animate-pulse",
    running: "bg-violet-500 animate-pulse",
    done: "bg-emerald-500",
    error: "bg-rose-500",
  }[status];
  return (
    <span className="flex items-center gap-2 tabular-nums">
      <span
        className={cn(
          "size-2 rounded-full transition-colors duration-200 motion-reduce:animate-none",
          tone
        )}
      />
      {statusText(status, seconds)}
    </span>
  );
}

/** The chart, with the best bar in full colour and a value on every one. */
function Chart({
  bars,
  headline,
  drawn,
}: {
  bars: CodeRunBar[];
  headline?: string;
  drawn: boolean;
}) {
  const max = Math.max(0, ...bars.map((b) => b.value)) || 1;
  return (
    <figure className="flex h-full flex-col px-5 pb-5">
      <figcaption className="font-medium text-[22px] text-zinc-950 leading-7 tracking-[-0.01em] dark:text-white">
        {headline}
      </figcaption>
      <div className="mt-auto flex items-end gap-1.5 sm:gap-2">
        {bars.map((bar, i) => {
          const share = bar.value / max;
          const best = bar.value === max;
          const rows = barRows(share);
          const delay = 0.12 + i * 0.05;
          return (
            <div
              className="flex min-w-0 flex-1 flex-col items-center"
              key={bar.label}
            >
              <motion.span
                animate={{ opacity: drawn ? 1 : 0, y: drawn ? 0 : 4 }}
                className={cn(
                  "mb-1.5 text-[13px] tabular-nums leading-4",
                  best
                    ? "font-medium text-zinc-950 dark:text-white"
                    : "text-zinc-500 dark:text-zinc-400"
                )}
                initial={false}
                transition={{
                  duration: 0.3,
                  ease: EASE_OUT,
                  delay: drawn ? delay + 0.3 : 0,
                }}
              >
                {bar.value.toLocaleString("en-US")}
              </motion.span>
              <motion.span
                animate={{
                  clipPath: drawn ? "inset(0% 0 0 0)" : "inset(100% 0 0 0)",
                }}
                className={cn(
                  "w-full",
                  best
                    ? "bg-violet-600 dark:bg-violet-400"
                    : "bg-violet-300 dark:bg-violet-500/60"
                )}
                initial={false}
                // Dithered, solid at the base and sparse at the top.
                style={{ height: rows * BAR_CELL, ...barDither(share) }}
                transition={
                  drawn
                    ? { duration: 0.55, ease: pixelEase(rows), delay }
                    : { duration: 0 }
                }
              />
              <span className="mt-2 w-full truncate text-center text-[13px] text-zinc-500 leading-4 dark:text-zinc-400">
                {bar.label}
              </span>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
