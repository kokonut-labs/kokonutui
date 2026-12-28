"use client";

/**
 * @author: @kokonutui
 * @description: Apple Activity Card
 * @version: 2.0.0
 * @date: 2027-01-01
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface ActivityData {
  label: string;
  color: string;
  /** Where the ring's gradient ends. The same color without it. */
  colorEnd?: string;
  /** Today. Can go past `target`: the ring keeps going for another lap. */
  current: number;
  target: number;
  unit: string;
  /** The days before today, oldest first. They fill the week of small rings. */
  history?: number[];
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
// The rings on a 100 x 100 grid, outermost first.
const STROKE = 9.5;
const GAP = 1.75;
const FIRST_R = (100 - STROKE) / 2;
// Rings draw one after another, this far apart (s).
const STAGGER = 0.12;
const DRAW_S = 1.1;
const DAY_S = 0.6;
// More than three laps would just be a solid ring.
const MAX_LAPS = 3;

const SAMPLE_ACTIVITIES: ActivityData[] = [
  {
    label: "MOVE",
    color: "#FF2D55",
    colorEnd: "#FF6B8B",
    current: 479,
    target: 800,
    unit: "CAL",
    history: [820, 610, 540, 930, 760, 300],
  },
  {
    label: "EXERCISE",
    color: "#A3F900",
    colorEnd: "#C5FF4D",
    current: 42,
    target: 30,
    unit: "MIN",
    history: [30, 45, 20, 12, 38, 25],
  },
  {
    label: "STAND",
    color: "#04C7DD",
    colorEnd: "#4DDFED",
    current: 6,
    target: 12,
    unit: "HR",
    history: [12, 10, 9, 12, 11, 7],
  },
];

// Neon hues wash out on white, so light mode caps their lightness (hue and
// chroma kept) and the gradient deepens instead of fading.
const RING_COLORS =
  "[--ring-from:oklch(from_var(--ring)_min(l,0.8)_c_h)] [--ring-to:oklch(from_var(--ring)_min(l,0.7)_c_h)] dark:[--ring-from:var(--ring)] dark:[--ring-to:var(--ring-end)]";

const colorsOf = (activity: ActivityData) =>
  ({
    "--ring": activity.color,
    "--ring-end": activity.colorEnd ?? activity.color,
  }) as CSSProperties;

const SAMPLE_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const radiusOf = (index: number) => FIRST_R - index * (STROKE + GAP);

const lapsOf = (value: number, target: number) =>
  target > 0 ? Math.min(Math.max(value / target, 0), MAX_LAPS) : 0;

/** As many decimals as the goal or the value is written with, up to one. */
const formatter = (...values: number[]) => {
  const digits = values.every(Number.isInteger) ? 0 : 1;
  const format = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
  return (value: number) => format.format(value);
};

/** A goal's value on its way to the picked day's. A ring and its number each run one. */
function useValue(value: number, index: number, inView: boolean) {
  const shown = useMotionValue(0);
  const drawn = useRef(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!inView) {
      return;
    }
    if (reduce) {
      shown.set(value);
      return;
    }
    const first = !drawn.current;
    const controls = animate(shown, value, {
      duration: first ? DRAW_S : DAY_S,
      delay: first ? index * STAGGER : 0,
      ease: EASE_OUT,
      onUpdate: () => {
        drawn.current = true;
      },
    });
    return () => controls.stop();
  }, [value, index, inView, reduce, shown]);

  return shown;
}

/**
 * One ring. Past the goal, the first lap stays full and a second one draws on
 * top of it, led by an end cap whose shadow falls on the lap below.
 */
function Ring({
  activity,
  value,
  index,
  inView,
  dimmed,
  onActive,
}: {
  activity: ActivityData;
  value: number;
  index: number;
  inView: boolean;
  dimmed: boolean;
  onActive: (index: number | null) => void;
}) {
  const gradientId = useId();
  const r = radiusOf(index);
  const shown = useValue(value, index, inView);
  const laps = useTransform(shown, (v) => lapsOf(v, activity.target));
  const base = useTransform(laps, (p) => 1 - Math.min(p, 1));
  const started = useTransform(laps, (p) => (p > 0.002 ? 1 : 0));
  const over = useTransform(laps, (p) => (p > 1 ? 1 : 0));
  // How far into the latest lap; a whole number of laps is a full lap.
  const rest = useTransform(laps, (p) => (p > 1 ? p - Math.floor(p) || 1 : 0));
  const lap = useTransform(rest, (p) => 1 - p);
  const turn = useTransform(rest, (p) => p * 360);
  const line = {
    cx: 50,
    cy: 50,
    r,
    fill: "none",
    strokeWidth: STROKE,
    pointerEvents: "none",
  } as const;
  const arc = {
    ...line,
    pathLength: 1,
    strokeDasharray: "1 1",
    strokeLinecap: "round",
  } as const;

  return (
    <g
      className={cn(
        "transition-opacity duration-200 ease-out",
        RING_COLORS,
        dimmed && "opacity-25"
      )}
      style={colorsOf(activity)}
    >
      <linearGradient id={gradientId} x1="0%" x2="100%" y1="0%" y2="100%">
        <stop offset="0%" style={{ stopColor: "var(--ring-from)" }} />
        <stop offset="100%" style={{ stopColor: "var(--ring-to)" }} />
      </linearGradient>
      <circle
        {...line}
        className="stroke-zinc-200/60 dark:stroke-zinc-800"
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") {
            onActive(index);
          }
        }}
        onPointerLeave={() => onActive(null)}
        pointerEvents="stroke"
      />
      <motion.circle
        {...arc}
        stroke={`url(#${gradientId})`}
        style={{ opacity: started, strokeDashoffset: base }}
      />
      <motion.g style={{ opacity: over }}>
        <motion.circle
          {...arc}
          style={{ stroke: "var(--ring-to)", strokeDashoffset: lap }}
        />
        <motion.g
          style={{
            rotate: turn,
            transformBox: "view-box",
            originX: 0.5,
            originY: 0.5,
          }}
        >
          <circle
            className="[filter:drop-shadow(0_-1px_1px_rgb(0_0_0/0.45))]"
            cx={50 + r}
            cy={50}
            pointerEvents="none"
            r={STROKE / 2}
            style={{ fill: "var(--ring-to)" }}
          />
        </motion.g>
      </motion.g>
    </g>
  );
}

/** One line of the list: the goal, and a number that moves with its ring. */
function Goal({
  activity,
  value,
  index,
  inView,
  dimmed,
  onActive,
}: {
  activity: ActivityData;
  value: number;
  index: number;
  inView: boolean;
  dimmed: boolean;
  onActive: (index: number | null) => void;
}) {
  const format = formatter(value, activity.target);
  const shown = useValue(value, index, inView);
  const text = useTransform(shown, (v) => format(v));
  return (
    <li
      className={cn(
        "flex flex-col transition-opacity duration-200 ease-out",
        dimmed && "opacity-40"
      )}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          onActive(index);
        }
      }}
      onPointerLeave={() => onActive(null)}
      style={{ "--goal": activity.color } as CSSProperties}
    >
      <span className="font-medium text-xs text-zinc-600 dark:text-zinc-400">
        {activity.label}
      </span>
      {/* The hues are too light for text on white, so light mode gives them
          one deeper lightness (3:1 or better for this large text). */}
      <span className="whitespace-nowrap font-semibold @max-[17rem]:text-xl text-2xl text-[oklch(from_var(--goal)_0.6_c_h)] tabular-nums leading-7 dark:text-(--goal)">
        <span className="sr-only">
          {format(value)} of {format(activity.target)} {activity.unit}
        </span>
        <span aria-hidden="true">
          <motion.span>{text}</motion.span>/{format(activity.target)}
          <span className="ml-1 text-sm text-zinc-600 dark:text-zinc-400">
            {activity.unit}
          </span>
        </span>
      </span>
    </li>
  );
}

/** A whole day in a few pixels. */
function SmallRings({
  activities,
  values,
}: {
  activities: ActivityData[];
  values: number[];
}) {
  return (
    <svg
      aria-hidden="true"
      className="size-full -rotate-90"
      fill="none"
      strokeWidth={STROKE + 1.5}
      viewBox="-2 -2 104 104"
    >
      {activities.map((activity, index) => {
        const p = Math.min(lapsOf(values[index], activity.target), 1);
        const at = { cx: 50, cy: 50, r: radiusOf(index) - index * 1.5 };
        return (
          <g
            className={RING_COLORS}
            key={activity.label}
            style={colorsOf(activity)}
          >
            <circle
              {...at}
              className="stroke-zinc-300/50 dark:stroke-zinc-600/50"
            />
            {p > 0 ? (
              <circle
                {...at}
                pathLength={1}
                strokeDasharray={`${p} 2`}
                strokeLinecap="round"
                style={{ stroke: "var(--ring-from)" }}
              />
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

export interface AppleActivityCardProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  title?: string;
  /** Heading level for the title, to fit the page outline. */
  titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  /** Up to four goals, outermost ring first. */
  activities?: ActivityData[];
  /** Short day names, ending with today. */
  days?: string[];
  className?: string;
}

export default function AppleActivityCard({
  title = "Activity",
  titleAs: Heading = "h2",
  activities = SAMPLE_ACTIVITIES,
  days = SAMPLE_DAYS,
  className,
  ref,
  ...props
}: AppleActivityCardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const inView = useInView(rootRef, { once: true, margin: "-40px" });
  const [active, setActive] = useState<number | null>(null);

  // Every day the goals have in common, ending with today.
  const past = Math.min(
    days.length - 1,
    ...activities.map((activity) => activity.history?.length ?? 0)
  );
  const week = Array.from({ length: past + 1 }, (_, i) => ({
    name: days.at(i - past - 1) ?? "",
    values: activities.map((activity) =>
      i === past ? activity.current : (activity.history?.at(i - past) ?? 0)
    ),
  }));
  const [picked, setPicked] = useState<number | null>(null);
  const day = Math.min(picked ?? past, past);
  const { name, values } = week[day];

  const moveDay = (event: KeyboardEvent<HTMLDivElement>) => {
    const to: Record<string, number> = {
      ArrowLeft: Math.max(0, day - 1),
      ArrowRight: Math.min(past, day + 1),
      Home: 0,
      End: past,
    };
    const next = to[event.key];
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    setPicked(next);
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  };

  return (
    <div
      {...props}
      className={cn(
        "mx-auto w-full max-w-sm rounded-[28px] border border-zinc-200 bg-white p-5 text-zinc-900 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-14px_rgb(0_0_0/0.14)] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100",
        className
      )}
      ref={rootRef}
    >
      <div className="flex items-baseline justify-between gap-3">
        <Heading className="truncate font-semibold text-[15px]">
          {title}
        </Heading>
        <p
          aria-live="polite"
          className="shrink-0 text-sm text-zinc-500 dark:text-zinc-400"
        >
          {day === past ? "Today" : name}
        </p>
      </div>

      <div className="@container mt-4">
        <div className="flex items-center gap-5">
          <svg
            aria-hidden="true"
            className="size-36 min-w-0 shrink -rotate-90 overflow-visible"
            viewBox="0 0 100 100"
          >
            {activities.map((activity, index) => (
              <Ring
                activity={activity}
                dimmed={active !== null && active !== index}
                index={index}
                inView={inView}
                key={activity.label}
                onActive={setActive}
                value={values[index]}
              />
            ))}
          </svg>
          <ul className="flex shrink-0 flex-col gap-3.5">
            {activities.map((activity, index) => (
              <Goal
                activity={activity}
                dimmed={active !== null && active !== index}
                index={index}
                inView={inView}
                key={activity.label}
                onActive={setActive}
                value={values[index]}
              />
            ))}
          </ul>
        </div>
      </div>

      {past > 0 ? (
        <div
          aria-label="Day"
          className="mt-5 flex justify-between border-zinc-100 border-t pt-3 dark:border-zinc-800"
          onKeyDown={moveDay}
          role="radiogroup"
        >
          {week.map((item, i) => (
            // biome-ignore lint/a11y/useSemanticElements: a radio input can't hold the drawing
            <button
              aria-checked={i === day}
              aria-label={i === past ? "Today" : item.name}
              className={cn(
                "relative flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-2xl pt-2 pb-1.5 outline-none transition-colors duration-150 ease-out focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-zinc-400",
                i === day
                  ? "bg-zinc-100 dark:bg-zinc-800"
                  : "hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
              )}
              key={item.name}
              onClick={() => setPicked(i)}
              role="radio"
              tabIndex={i === day ? 0 : -1}
              type="button"
            >
              <span className="block size-8">
                <SmallRings activities={activities} values={item.values} />
              </span>
              <span
                className={cn(
                  "text-[11px]",
                  i === day
                    ? "font-medium text-zinc-900 dark:text-zinc-100"
                    : "text-zinc-500 dark:text-zinc-400"
                )}
              >
                {item.name}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
