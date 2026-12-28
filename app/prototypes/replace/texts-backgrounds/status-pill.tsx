"use client";

import { MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type Status = "connecting" | "online" | "degraded" | "offline";

export interface StatusPillProps
  extends Omit<ComponentProps<"span">, "children"> {
  status?: Status;
  /** Your own words for a status. */
  labels?: Partial<Record<Status, string>>;
  /** A short fact after the word, such as "24 ms". */
  detail?: string;
  /** Adds a Retry button while offline. */
  onRetry?: () => void;
  size?: "sm" | "md" | "lg";
}

const ORDER: Status[] = ["connecting", "online", "degraded", "offline"];
const LABELS: Record<Status, string> = {
  connecting: "Connecting",
  online: "Online",
  degraded: "Unstable",
  offline: "Offline",
};
const TINT: Record<Status, string> = {
  connecting:
    "bg-sky-50 text-sky-800 ring-sky-600/20 dark:bg-sky-400/10 dark:text-sky-200 dark:ring-sky-300/25",
  online:
    "bg-emerald-50 text-emerald-800 ring-emerald-600/25 dark:bg-emerald-400/10 dark:text-emerald-200 dark:ring-emerald-300/25",
  degraded:
    "bg-orange-50 text-orange-800 ring-orange-600/25 dark:bg-orange-400/10 dark:text-orange-200 dark:ring-orange-300/25",
  offline:
    "bg-red-50 text-red-800 ring-red-600/20 dark:bg-red-400/10 dark:text-red-200 dark:ring-red-300/25",
};
const STROKE: Record<Status, string> = {
  connecting: "stroke-sky-500 dark:stroke-sky-400",
  online: "stroke-emerald-500 dark:stroke-emerald-400",
  degraded: "stroke-orange-500 dark:stroke-orange-400",
  offline: "stroke-red-500 dark:stroke-red-400",
};
/** The higher, the better: a better status rises in, a worse one drops. */
const HEALTH: Record<Status, number> = {
  offline: 0,
  degraded: 1,
  connecting: 2,
  online: 3,
};
const SIZE = {
  sm: "h-7 gap-1.5 pr-2.5 pl-2 text-[13px]",
  md: "h-9 gap-2 pr-3.5 pl-2.5 text-sm",
  lg: "h-14 gap-3 pr-6 pl-4.5 text-[22px] tracking-[-0.02em]",
};
const EASE = [0.23, 1, 0.32, 1] as const;

const W = 28;
const H = 16;
const POINTS = 29;

type Mix = Record<Status, number>;
const only = (status: Status): Mix => ({
  connecting: 0,
  online: 0,
  degraded: 0,
  offline: 0,
  [status]: 1,
});

const peak = (cell: number, beat: number) =>
  (cell % 2 ? 1 : -1) *
  (0.35 + 0.65 * Math.abs(Math.sin(cell * 7.3 + beat * 2.7)));

/** One line, four ways to move. Changing status blends from one to the next. */
function trace(t: number, mix: Mix) {
  let d = "";
  // Searching: one bump runs along the line and back.
  const seek = 0.5 + 0.42 * Math.sin(t * 2.6);
  for (let i = 0; i < POINTS; i += 1) {
    const x = i / (POINTS - 1);
    const ends = Math.min(1, Math.min(x, 1 - x) * 7);
    const bump = Math.exp(-(((x - seek) / 0.13) ** 2));
    const wave = Math.sin(x * 9.4 - t * 3.6);
    // Losing packets: uneven teeth that stall, then jump.
    const beat = Math.floor(t * 4);
    const cell = Math.floor(i / 4);
    const part = (i % 4) / 4;
    const tooth = peak(cell, beat) * (1 - part) + peak(cell + 1, beat) * part;
    const y =
      mix.connecting * bump * 1.05 +
      mix.online * wave * 0.72 +
      mix.degraded * tooth * 0.85;
    d += `${i ? "L" : "M"}${(1 + x * (W - 2)).toFixed(2)} ${(H / 2 - y * ends * (H / 2 - 1.6)).toFixed(2)}`;
  }
  return d;
}

/** The gap in the middle of the line when nothing gets through. */
const cut = (offline: number) =>
  `${(50 - 13 * offline).toFixed(1)} ${(26 * offline).toFixed(1)} 100`;

function Signal({ status, className }: { status: Status; className: string }) {
  const path = useRef<SVGPathElement>(null);
  const mix = useRef<Mix>(only(status));
  const [first] = useState(() => trace(0.9, only(status)));

  useEffect(() => {
    const line = path.current;
    if (!line) {
      return;
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let time = 0.9;
    let seen = true;
    /** Moves each shape toward its share of the line. True while any still moves. */
    const blend = (dt: number) => {
      let moving = false;
      for (const key of ORDER) {
        const to = key === status ? 1 : 0;
        const from = mix.current[key];
        const next = still.matches ? to : from + (to - from) * dt * 9;
        mix.current[key] = Math.abs(to - next) < 0.004 ? to : next;
        moving ||= mix.current[key] !== to;
      }
      return moving;
    };
    const draw = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      const moving = blend(dt);
      if (!still.matches) {
        time += dt;
      }
      line.setAttribute("d", trace(time, mix.current));
      line.setAttribute("stroke-dasharray", cut(mix.current.offline));
      // A flat line has nothing left to draw, so it stops asking for frames.
      if (seen && (moving || !(still.matches || status === "offline"))) {
        frame = requestAnimationFrame(draw);
      }
    };
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && !frame) {
        last = 0;
        frame = requestAnimationFrame(draw);
      }
    });
    watch.observe(line);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [status]);

  return (
    <svg
      aria-hidden="true"
      className={cn("shrink-0", className)}
      fill="none"
      viewBox={`0 0 ${W} ${H}`}
    >
      <path
        className={cn(
          "transition-[stroke] duration-300 ease-out",
          STROKE[status]
        )}
        d={first}
        pathLength={100}
        ref={path}
        strokeDasharray={cut(status === "offline" ? 1 : 0)}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
      />
    </svg>
  );
}

/** Swaps a word letter by letter while the pill takes its new width. */
function Word({
  children: word,
  up,
  className,
}: {
  children: string;
  up: boolean;
  className?: string;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | "auto">("auto");
  const [pair, setPair] = useState({ now: word, old: "", turn: 0 });
  if (pair.now !== word) {
    setPair({ now: word, old: pair.now, turn: pair.turn + 1 });
  }
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) {
      return;
    }
    const read = () => setWidth(node.offsetWidth);
    read();
    // The web font can land after the first measure.
    const watch = new ResizeObserver(read);
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  const from = up ? "70%" : "-70%";
  const to = up ? "-70%" : "70%";

  return (
    <motion.span
      animate={{ width }}
      className={cn(
        "relative block whitespace-pre [clip-path:inset(-60%_-1px)]",
        className
      )}
      initial={false}
      transition={{ type: "spring", duration: 0.45, bounce: 0.12 }}
    >
      <span className="invisible block w-fit" ref={box}>
        {word}
      </span>
      {pair.turn > 0 && (
        <span className="absolute inset-y-0 left-0" key={`old-${pair.turn}`}>
          {Array.from(pair.old).map((letter, i) => (
            <motion.span
              animate={{ opacity: 0, y: to, filter: "blur(3px)" }}
              className="inline-block"
              initial={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              // biome-ignore lint/suspicious/noArrayIndexKey: letters of one word
              key={i}
              transition={{ duration: 0.18, ease: "easeOut", delay: i * 0.012 }}
            >
              {letter}
            </motion.span>
          ))}
        </span>
      )}
      <span className="absolute inset-y-0 left-0" key={`now-${pair.turn}`}>
        {Array.from(word).map((letter, i) => (
          <motion.span
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            className="inline-block"
            initial={
              pair.turn > 0 && { opacity: 0, y: from, filter: "blur(3px)" }
            }
            // biome-ignore lint/suspicious/noArrayIndexKey: letters of one word
            key={i}
            transition={{ duration: 0.34, ease: EASE, delay: 0.05 + i * 0.018 }}
          >
            {letter}
          </motion.span>
        ))}
      </span>
    </motion.span>
  );
}

/** A live connection status. One line carries it: it searches, flows, stutters or breaks. */
export default function StatusPill({
  status = "online",
  labels,
  detail,
  onRetry,
  size = "md",
  className,
  ...props
}: StatusPillProps) {
  const [trend, setTrend] = useState({ status, up: true });
  if (trend.status !== status) {
    setTrend({ status, up: HEALTH[status] > HEALTH[trend.status] });
  }
  const label = labels?.[status] ?? LABELS[status];
  const retry = status === "offline" && onRetry;

  return (
    <MotionConfig reducedMotion="user">
      <span
        {...props}
        className={cn(
          "inline-flex w-fit items-center whitespace-nowrap rounded-full font-medium ring-1 ring-inset transition-[background-color,color,box-shadow] duration-300 ease-out",
          SIZE[size],
          TINT[status],
          retry && (size === "lg" ? "pr-2" : "pr-1"),
          className
        )}
        data-status={status}
      >
        <Signal
          className={cn(
            "w-auto",
            { sm: "h-3", md: "h-[15px]", lg: "h-[22px]" }[size]
          )}
          status={status}
        />
        <output className="sr-only">
          {label}
          {detail ? `, ${detail}` : ""}
        </output>
        <span aria-hidden className="flex items-center">
          <Word up={trend.up}>{label}</Word>
          {detail && !retry ? (
            <span className="ml-[0.5em] font-normal tabular-nums opacity-75">
              {detail}
            </span>
          ) : null}
        </span>
        {retry ? (
          <motion.button
            animate={{ opacity: 1, x: 0 }}
            className={cn(
              "relative rounded-full bg-red-700 font-medium text-white tracking-normal outline-none transition-[background-color] duration-150 after:absolute after:-inset-2 hover:bg-red-800 focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2 dark:bg-red-300 dark:text-red-950 dark:focus-visible:ring-red-300 dark:focus-visible:ring-offset-zinc-950 dark:hover:bg-red-200",
              {
                sm: "h-5 px-2 text-xs",
                md: "h-7 px-3 text-[13px]",
                lg: "h-10 px-4 text-base",
              }[size]
            )}
            initial={{ opacity: 0, x: -6 }}
            onClick={onRetry}
            transition={{ duration: 0.25, ease: EASE, delay: 0.12 }}
            type="button"
          >
            Retry
          </motion.button>
        ) : null}
      </span>
    </MotionConfig>
  );
}
