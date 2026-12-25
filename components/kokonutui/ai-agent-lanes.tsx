"use client";

/**
 * @author: @kokonutui
 * @description: AI Agent Lanes
 * @version: 1.1.0
 * @date: 2026-10-21
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, Pause, Play, RotateCcw } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export type ToolKind = "think" | "search" | "read" | "write";

export interface AgentStep {
  tool: ToolKind;
  label: string;
  /** Seconds from the start of the run. */
  start: number;
  /** Leave it out while the step is still running. */
  end?: number;
  /** What came back, shown once the step is done. */
  result?: string;
}

export interface AgentLane {
  id: string;
  name: string;
  steps: AgentStep[];
  /** One line the sub-agent hands back to the lead. */
  summary?: string;
}

export interface AIAgentLanesProps
  extends Omit<ComponentProps<"div">, "children"> {
  task?: string;
  /** The first lane is the lead; the others are sub-agents it starts. */
  lanes?: AgentLane[];
  /**
   * The lead's final answer. Played back, it types out as the lead's last
   * step runs; live, it shows as you pass it, so stream it straight in.
   */
  answer?: string;
  /**
   * Seconds since the run started, from your own clock. Pass it to draw a
   * run as it happens; leave it out and the lanes play back on their own.
   */
  elapsed?: number;
  /**
   * Live only: the run is over. Steps can all have ended while the next one
   * is still on its way, so only your app knows.
   */
  done?: boolean;
  className?: string;
}

/** A step with its end filled in: an open step ends just after `now`. */
type PlacedStep = AgentStep & { end: number };
type PlacedLane = Omit<AgentLane, "steps"> & { steps: PlacedStep[] };

/** Keeps open steps running: their bar reaches `now`, never past it. */
const OPEN_MARGIN = 0.001;

function placeLanes(lanes: AgentLane[], elapsed?: number): PlacedLane[] {
  return lanes.map((lane) => ({
    ...lane,
    steps: lane.steps.map((step) => ({
      ...step,
      end:
        step.end ??
        (elapsed === undefined ? step.start + 1 : elapsed + OPEN_MARGIN),
    })),
  }));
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

/** Reading is a dithered tint of searching, and thinking is sparse grey. */
const TOOL_DITHER: Partial<Record<ToolKind, CSSProperties>> = {
  think: pixelMask(4, 4, () => 0.375, 2),
  read: pixelMask(4, 4, () => 0.5, 2),
};

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const LANE_H = 36;
/** Seconds between the time labels; the first that leaves 8 or fewer is used. */
const TICKS = [2, 5, 10, 15, 30, 60, 120, 300, 600, 1800, 3600];

const DEMO_LANES: AgentLane[] = [
  {
    id: "lead",
    name: "Lead",
    steps: [
      {
        tool: "think",
        label: "Split the question",
        start: 0,
        end: 1.4,
        result: "Three parts: getting there, where to meet, and the weather.",
      },
      {
        tool: "write",
        label: "Write the answer",
        start: 10.4,
        end: 13.6,
      },
    ],
  },
  {
    id: "flights",
    name: "Flights",
    summary: "Lisbon and Valencia have the most direct routes",
    steps: [
      {
        tool: "search",
        label: "Direct flights from 11 offices",
        start: 1.6,
        end: 3.3,
        result: "142 routes across 6 cities",
      },
      {
        tool: "read",
        label: "airline route maps",
        start: 3.3,
        end: 5.5,
        result: "Lisbon 10/11, Valencia 9/11, Porto 7/11",
      },
      {
        tool: "think",
        label: "Rank by direct routes",
        start: 5.5,
        end: 6.8,
      },
    ],
  },
  {
    id: "venues",
    name: "Venues",
    summary: "3 venues under €90 a head",
    steps: [
      {
        tool: "search",
        label: "Offsite venues for 30 people",
        start: 1.7,
        end: 2.9,
        result: "24 venues",
      },
      {
        tool: "read",
        label: "Lisbon venue pages",
        start: 2.9,
        end: 4.5,
        result: "Palácio Chiado, LX Factory loft",
      },
      {
        tool: "read",
        label: "Valencia venue pages",
        start: 4.5,
        end: 6.2,
        result: "Veles e Vents",
      },
      {
        tool: "think",
        label: "Compare price per head",
        start: 6.2,
        end: 9.6,
      },
    ],
  },
  {
    id: "weather",
    name: "Weather",
    summary: "18–21°C and little rain in May",
    steps: [
      {
        tool: "search",
        label: "Average May temperature",
        start: 1.8,
        end: 2.8,
        result: "6 cities",
      },
      {
        tool: "read",
        label: "climate tables",
        start: 2.8,
        end: 4.6,
        result: "Lisbon 21°C, Valencia 22°C",
      },
      {
        tool: "think",
        label: "Check rainy days",
        start: 4.6,
        end: 5.4,
      },
    ],
  },
];

const DEMO_ANSWER =
  "Go with Lisbon. Ten of your eleven offices fly there direct, Palácio Chiado fits 30 people at €84 a head, and late May averages 21°C with little rain. Valencia is a close second if you want the beach.";

const TOOL_STYLE: Record<ToolKind, string> = {
  think: "bg-zinc-500 dark:bg-zinc-400",
  search: "bg-teal-600 dark:bg-teal-500",
  read: "bg-teal-600 dark:bg-teal-500",
  write: "bg-zinc-900 dark:bg-zinc-100",
};

const TOOL_NAME: Record<ToolKind, string> = {
  think: "Thinking",
  search: "Search",
  read: "Read",
  write: "Write",
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

const formatTime = (s: number) => `${s.toFixed(1)}s`;

export default function AIAgentLanes({
  task = "Where should our 30-person team meet for a May offsite?",
  lanes: lanesProp,
  answer: answerProp,
  elapsed,
  done: doneProp = false,
  className,
  ref,
  ...props
}: AIAgentLanesProps) {
  const reduceMotion = useReducedMotion();
  const live = elapsed !== undefined;
  // The demo's answer only goes with the demo's run.
  const answer = answerProp ?? (lanesProp ? "" : DEMO_ANSWER);
  const lanes = useMemo(
    () => placeLanes(lanesProp ?? DEMO_LANES, elapsed),
    [lanesProp, elapsed]
  );
  const total = Math.max(
    OPEN_MARGIN,
    elapsed ?? 0,
    ...lanes.flatMap((l) => l.steps.map((s) => s.end))
  );
  const [played, setNow] = useState(0);
  const now = elapsed ?? played;
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState(lanes[0]?.id ?? "");
  const [hover, setHover] = useState<{ lane: number; step: number } | null>(
    null
  );
  const nowRef = useRef(0);
  nowRef.current = now;
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  // The run plays only while the card is on screen: it starts the first time
  // it scrolls into view and holds its place while scrolled away.
  const [visible, setVisible] = useState(false);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) {
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) {
        setSeen(true);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Start once it's first seen; reduced motion shows the finished run.
  useEffect(() => {
    if (live) {
      return;
    }
    if (reduceMotion) {
      setNow(total);
      return;
    }
    if (!seen) {
      return;
    }
    const id = setTimeout(() => setPlaying(true), 500);
    return () => clearTimeout(id);
  }, [live, reduceMotion, total, seen]);

  useEffect(() => {
    if (!(playing && visible) || live) {
      return;
    }
    let frame = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const next = Math.min(total, nowRef.current + (t - last) / 1000);
      last = t;
      setNow(next);
      if (next >= total) {
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, visible, total, live]);

  const done = live ? doneProp : now >= total;
  // Undefined before the first event of a live run.
  const lead: PlacedLane | undefined = lanes[0];
  const subs = lanes.slice(1);
  const running = subs.filter(
    (l) => l.steps.length > 0 && now >= l.steps[0].start && now < laneEnd(l)
  ).length;
  const x = (t: number) => `${(t / total) * 100}%`;
  const shownLane = lanes.find((l) => l.id === selected) ?? lead;
  const hoverStep = hover ? lanes[hover.lane]?.steps[hover.step] : undefined;

  const toggle = () => {
    if (done) {
      setNow(0);
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  };

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-2xl rounded-2xl bg-white ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10",
        className
      )}
      ref={rootRef}
    >
      <header className="flex items-start justify-between gap-4 border-black/[0.06] border-b px-4 py-3 dark:border-white/[0.08]">
        <div className="min-w-0">
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            {statusLine(done, running, now, total)}
          </p>
          <h2 className="mt-0.5 font-medium text-sm text-zinc-900 leading-snug dark:text-zinc-100">
            {task}
          </h2>
        </div>
        {live ? null : (
          <button
            aria-label={playButtonLabel(done, playing)}
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-zinc-600 ring-1 ring-black/10 transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:text-zinc-300 dark:ring-white/15 dark:hover:bg-white/[0.07] dark:hover:text-white"
            onClick={toggle}
            type="button"
          >
            <PlayIcon done={done} playing={playing} />
          </button>
        )}
      </header>

      <div className="px-4 pt-4">
        <div className="flex">
          <ul className="w-[84px] shrink-0 sm:w-28">
            {lanes.map((lane, i) => (
              <li key={lane.id} style={{ height: LANE_H }}>
                <LaneLabel
                  active={shownLane === lane}
                  finished={
                    i > 0 && lane.steps.length > 0 && now >= laneEnd(lane)
                  }
                  lane={lane}
                  lead={i === 0}
                  onSelect={() => setSelected(lane.id)}
                  started={lane.steps.length > 0 && now >= lane.steps[0].start}
                />
              </li>
            ))}
          </ul>

          <div className="relative min-w-0 flex-1">
            {lead ? (
              <Connectors lead={lead} now={now} subs={subs} total={total} />
            ) : null}
            {lanes.map((lane, li) => (
              <div
                className="relative border-black/[0.05] border-b border-dashed last:border-b-0 dark:border-white/[0.06]"
                key={lane.id}
                style={{ height: LANE_H }}
              >
                {lane.steps.map((step, si) => (
                  <StepBar
                    key={`${step.label}-${step.start}`}
                    left={x(step.start)}
                    now={now}
                    onHover={(on) =>
                      setHover(on ? { lane: li, step: si } : null)
                    }
                    onSelect={() => setSelected(lane.id)}
                    step={step}
                    width={x(step.end - step.start)}
                  />
                ))}
              </div>
            ))}
            {/* Moved with translate, not left, so the playhead skips layout
                on every frame. The full-width layer makes its % the track's,
                and the clip keeps it from widening the page. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -right-px left-0 overflow-hidden"
            >
              <div className="h-full" style={{ translate: `${x(now)} 0` }}>
                <div className="h-full w-px bg-zinc-900/70 dark:bg-white/70" />
              </div>
            </div>
            <AnimatePresence>
              {/* A bar scrubbed out of existence never fires pointerleave. */}
              {hoverStep && hover && now > hoverStep.start && (
                <StepTip
                  key={`${hover.lane}-${hover.step}`}
                  now={now}
                  step={hoverStep}
                  top={hover.lane * LANE_H}
                  total={total}
                />
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className={cn("flex items-center", live && "hidden")}>
          <span className="w-[84px] shrink-0 sm:w-28" />
          <Scrubber
            now={now}
            onScrub={(t) => {
              setPlaying(false);
              setNow(t);
            }}
            total={total}
          />
        </div>
      </div>

      {shownLane ? (
        <Transcript
          answer={answer}
          lane={shownLane}
          lead={shownLane === lead}
          live={live}
          now={now}
        />
      ) : null}
    </div>
  );
}

const laneEnd = (lane: PlacedLane) => lane.steps.at(-1)?.end ?? 0;

const statusLine = (
  done: boolean,
  running: number,
  now: number,
  total: number
) => {
  if (done) {
    return `Done in ${formatTime(total)}`;
  }
  if (running > 0) {
    return `${running} ${running === 1 ? "agent" : "agents"} working · ${formatTime(now)}`;
  }
  return now === 0 ? "Ready" : `Lead agent · ${formatTime(now)}`;
};

const playButtonLabel = (done: boolean, playing: boolean) => {
  if (done) {
    return "Replay run";
  }
  return playing ? "Pause" : "Play";
};

const FACE =
  "absolute inset-0 size-3.5 transition-[opacity,filter,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none";
const face = (on: boolean) =>
  on ? "scale-100 opacity-100 blur-0" : "scale-[0.3] opacity-0 blur-[3px]";

/** Play, pause and replay stay mounted and crossfade, so the swap reads as one control. */
function PlayIcon({ done, playing }: { done: boolean; playing: boolean }) {
  return (
    <span aria-hidden="true" className="relative size-3.5">
      <Play className={cn(FACE, face(!(done || playing)))} />
      <Pause className={cn(FACE, face(!done && playing))} />
      <RotateCcw className={cn(FACE, face(done))} />
    </span>
  );
}

function LaneLabel({
  lane,
  lead,
  active,
  started,
  finished,
  onSelect,
}: {
  lane: PlacedLane;
  lead: boolean;
  active: boolean;
  started: boolean;
  finished: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "-ml-1.5 flex h-7 max-w-full items-center gap-1.5 rounded-md px-1.5 text-left text-[12px] transition-colors duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-900/30 dark:focus-visible:ring-white/30",
        active
          ? "bg-zinc-100 font-medium text-zinc-900 dark:bg-white/[0.08] dark:text-zinc-100"
          : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100",
        !started && "[&_svg]:opacity-50"
      )}
      onClick={onSelect}
      type="button"
    >
      <span className="relative flex size-3.5 shrink-0 items-center justify-center">
        <AnimatePresence initial={false} mode="popLayout">
          {finished ? (
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              className="flex size-3.5 items-center justify-center rounded-full bg-teal-600 text-white dark:bg-teal-500"
              initial={{ opacity: 0, scale: 0.5 }}
              key="done"
              transition={{ duration: 0.25, ease: EASE_OUT }}
            >
              <Check className="size-2.5" strokeWidth={3} />
            </motion.span>
          ) : (
            <motion.span
              className={cn(
                "size-2 rounded-full",
                lead
                  ? "bg-zinc-900 dark:bg-zinc-100"
                  : "ring-[1.5px] ring-zinc-400 ring-inset dark:ring-zinc-500"
              )}
              exit={{ opacity: 0 }}
              key="dot"
            />
          )}
        </AnimatePresence>
      </span>
      <span className="truncate" title={lane.name}>
        {lane.name}
      </span>
    </button>
  );
}

function StepBar({
  step,
  now,
  left,
  width,
  onHover,
  onSelect,
}: {
  step: PlacedStep;
  now: number;
  left: string;
  width: string;
  onHover: (on: boolean) => void;
  onSelect: () => void;
}) {
  const progress = clamp01((now - step.start) / (step.end - step.start));
  if (progress <= 0) {
    return null;
  }
  const style: CSSProperties = { left, width };
  return (
    <button
      aria-label={`${TOOL_NAME[step.tool]}: ${step.label}`}
      className="absolute top-1/2 h-4 -translate-y-1/2 rounded-[4px] px-px outline-hidden after:absolute after:inset-x-0 after:-inset-y-2.5 after:content-[''] focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/40"
      onBlur={() => onHover(false)}
      onClick={onSelect}
      onFocus={() => onHover(true)}
      onPointerEnter={() => onHover(true)}
      onPointerLeave={() => onHover(false)}
      style={style}
      type="button"
    >
      <span
        className={cn("block h-full rounded-[3px]", TOOL_STYLE[step.tool])}
        // A clip, not a width, keeps the fill off layout and its corners round.
        style={{
          ...TOOL_DITHER[step.tool],
          clipPath: `inset(0 ${(1 - progress) * 100}% 0 0 round 3px)`,
        }}
      />
    </button>
  );
}

function StepTip({
  step,
  now,
  top,
  total,
}: {
  step: PlacedStep;
  now: number;
  top: number;
  total: number;
}) {
  const mid = (step.start + step.end) / 2 / total;
  const finished = now >= step.end;
  const anchor: CSSProperties =
    mid > 0.6
      ? { right: `${(1 - step.end / total) * 100}%` }
      : { left: `${(step.start / total) * 100}%` };
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="pointer-events-none absolute z-20 w-56 -translate-y-full rounded-lg bg-zinc-900 px-3 py-2 text-[12px] text-zinc-300 shadow-lg dark:bg-zinc-800 dark:ring-1 dark:ring-white/10"
      exit={{ opacity: 0, transition: { duration: 0.08 } }}
      initial={{ opacity: 0, y: 3 }}
      style={{ ...anchor, top: top + 4 }}
      transition={{ duration: 0.14, ease: EASE_OUT }}
    >
      <p className="flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
        <span>{TOOL_NAME[step.tool]}</span>
        <span className="font-mono tabular-nums">
          {formatTime(Math.min(now, step.end) - step.start)}
        </span>
      </p>
      <p className="mt-0.5 font-medium text-white">{step.label}</p>
      {step.result && (
        <p className="mt-1 text-zinc-500 dark:text-zinc-400">
          {finished ? step.result : "Waiting for results…"}
        </p>
      )}
    </motion.div>
  );
}

/** Lines from the lead out to each sub-agent, and back when they report. */
function Connectors({
  lead,
  subs,
  now,
  total,
}: {
  lead: PlacedLane;
  subs: PlacedLane[];
  now: number;
  total: number;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    // clientWidth on an <svg> reads 0 in some engines; the observed box does not.
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fork = lead.steps[0]?.end ?? 0;
  // Live, nobody knows when the lead picks the work back up until it does.
  const join = lead.steps.length > 1 ? lead.steps.at(-1)?.start : undefined;
  const xAt = (t: number) => (t / total) * width;
  const yAt = (lane: number) => lane * LANE_H + LANE_H / 2;
  const reach = (from: number, to: number) =>
    clamp01((now - from) / (to - from));
  const top = yAt(0);
  const fx = xAt(fork);

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      ref={ref}
    >
      {width > 0 && (
        <>
          {/* The lead waits on its sub-agents between handing off and writing. */}
          <line
            className="stroke-zinc-300 dark:stroke-zinc-600"
            strokeDasharray="2 3"
            x1={fx}
            x2={xAt(Math.min(Math.max(now, fork), join ?? total))}
            y1={top}
            y2={top}
          />
          {subs.map((lane, i) => {
            const y = yAt(i + 1);
            const sx = xAt(lane.steps[0]?.start ?? fork);
            const ex = xAt(laneEnd(lane));
            const out = `M ${fx} ${top} C ${fx + 6} ${top} ${fx + 2} ${y} ${sx} ${y}`;
            const jx = join === undefined ? 0 : xAt(join);
            const back = `M ${ex} ${y} C ${jx - 18} ${y} ${jx - 12} ${top} ${jx} ${top}`;
            return (
              <g
                className="fill-none stroke-zinc-400 dark:stroke-zinc-500"
                key={lane.id}
              >
                <path
                  d={out}
                  pathLength={1}
                  strokeDasharray="1 1"
                  strokeDashoffset={1 - reach(fork, fork + 0.2)}
                />
                {join === undefined || lane.steps.length === 0 ? null : (
                  <path
                    d={back}
                    pathLength={1}
                    strokeDasharray="1 1"
                    strokeDashoffset={1 - reach(join - 0.35, join)}
                  />
                )}
              </g>
            );
          })}
        </>
      )}
    </svg>
  );
}

function Scrubber({
  now,
  total,
  onScrub,
}: {
  now: number;
  total: number;
  onScrub: (t: number) => void;
}) {
  const every = TICKS.find((t) => total / t <= 8) ?? Math.ceil(total / 8);
  const ticks = Array.from(
    { length: Math.floor(total / every) + 1 },
    (_, i) => i * every
  );
  return (
    <div className="relative min-w-0 flex-1 pt-1 pb-3">
      <div className="relative h-4 text-[10px] text-zinc-500 tabular-nums dark:text-zinc-400">
        {ticks.map((t) => (
          <span
            className="absolute -translate-x-1/2 font-mono first:translate-x-0"
            key={t}
            style={{ left: `${(t / total) * 100}%` }}
          >
            {t}s
          </span>
        ))}
      </div>
      <input
        aria-label="Run time"
        aria-valuetext={formatTime(now)}
        className="peer absolute inset-x-0 -top-1 h-6 w-full cursor-ew-resize opacity-0"
        max={total}
        min={0}
        onChange={(e) => onScrub(Number(e.target.value))}
        step={0.1}
        type="range"
        value={now}
      />
      {/* The range input is invisible, so its focus ring lives on the knob. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-[3px] h-[7px] w-[7px] -translate-x-1/2 rounded-full bg-zinc-900 peer-focus-visible:ring-2 peer-focus-visible:ring-zinc-900/30 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-white dark:bg-white dark:peer-focus-visible:ring-white/40 dark:peer-focus-visible:ring-offset-zinc-900"
        style={{ left: `${(now / total) * 100}%` }}
      />
    </div>
  );
}

function Legend() {
  return (
    <ul className="hidden shrink-0 items-center gap-3 text-[10px] text-zinc-500 sm:flex dark:text-zinc-400">
      {(["search", "read", "think", "write"] as const).map((tool) => (
        <li className="flex items-center gap-1" key={tool}>
          <span
            className={cn("h-2 w-3 rounded-[2px]", TOOL_STYLE[tool])}
            style={TOOL_DITHER[tool]}
          />
          {TOOL_NAME[tool]}
        </li>
      ))}
    </ul>
  );
}

/** How much of the answer shows: all of it live, typed out in playback. */
function writtenAnswer(
  answer: string,
  writing: PlacedStep | undefined,
  now: number,
  live: boolean
) {
  if (!writing || now < writing.start) {
    return "";
  }
  if (live) {
    return answer;
  }
  const share = clamp01((now - writing.start) / (writing.end - writing.start));
  return answer.slice(0, Math.round(answer.length * share));
}

function Transcript({
  lane,
  lead,
  now,
  answer,
  live,
}: {
  lane: PlacedLane;
  lead: boolean;
  now: number;
  answer: string;
  live: boolean;
}) {
  const steps = lane.steps.filter((s) => now >= s.start);
  const writing = lead ? lane.steps.at(-1) : undefined;
  const written = writtenAnswer(answer, writing, now, live);

  return (
    <div className="min-h-[148px] border-black/[0.06] border-t px-4 py-3 dark:border-white/[0.08]">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          {lane.name}
          {lane.summary && now >= laneEnd(lane) && (
            <span className="text-zinc-900 dark:text-zinc-100">
              {" "}
              · {lane.summary}
            </span>
          )}
        </p>
        <Legend />
      </div>
      {written ? (
        <p className="text-[13px] text-zinc-800 leading-relaxed dark:text-zinc-200">
          {written}
          {now < (writing?.end ?? 0) && (
            <span className="ml-0.5 inline-block h-3 w-1.5 translate-y-[2px] rounded-[2px] bg-zinc-800 dark:bg-zinc-200" />
          )}
        </p>
      ) : (
        <ol className="space-y-1.5">
          {steps.length === 0 && (
            <li className="text-[12px] text-zinc-500 dark:text-zinc-400">
              Not started yet
            </li>
          )}
          {steps.map((step) => {
            const finished = now >= step.end;
            return (
              <li
                className="flex items-baseline gap-2 text-[12px]"
                key={`${step.label}-${step.start}`}
              >
                <span
                  className={cn(
                    "mt-px size-1.5 shrink-0 translate-y-[-1px] rounded-full",
                    finished
                      ? "bg-zinc-300 dark:bg-zinc-600"
                      : "animate-pulse bg-teal-600 motion-reduce:animate-none dark:bg-teal-400"
                  )}
                />
                <span className="w-14 shrink-0 text-zinc-500 dark:text-zinc-400">
                  {TOOL_NAME[step.tool]}
                </span>
                <span className="min-w-0 text-zinc-700 dark:text-zinc-300">
                  {step.label}
                  {finished && step.result && (
                    <span className="text-zinc-500 dark:text-zinc-400">
                      {" "}
                      → {step.result}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
