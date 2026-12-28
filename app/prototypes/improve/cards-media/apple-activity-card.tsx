"use client";

/**
 * @author: @kokonutui
 * @description: Apple Activity Card
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Droplet, Footprints, Timer } from "lucide-react";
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
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface ActivityData {
  label: string;
  color: string;
  /** Today. Can go past `target`: the ring keeps going for another lap. */
  current: number;
  target: number;
  unit: string;
  icon?: ReactNode;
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
    label: "Focus",
    color: "#7c5cff",
    current: 3.2,
    target: 4,
    unit: "h",
    icon: <Timer />,
    history: [4.5, 3.1, 2.4, 4.2, 5, 1.2],
  },
  {
    label: "Steps",
    color: "#ff4b6e",
    current: 11_840,
    target: 9000,
    unit: "steps",
    icon: <Footprints />,
    history: [6200, 9400, 7100, 4300, 10_200, 12_600],
  },
  {
    label: "Water",
    color: "#0ea5e9",
    current: 1.4,
    target: 2,
    unit: "L",
    icon: <Droplet />,
    history: [2, 1.6, 2.2, 1.1, 1.8, 0.9],
  },
];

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
    stroke: activity.color,
    strokeDasharray: "1 1",
    strokeLinecap: "round",
  } as const;

  return (
    <g
      className={cn(
        "transition-opacity duration-200 ease-out",
        dimmed && "opacity-25"
      )}
    >
      <circle
        {...line}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") {
            onActive(index);
          }
        }}
        onPointerLeave={() => onActive(null)}
        opacity={0.16}
        pointerEvents="stroke"
        stroke={activity.color}
      />
      <motion.circle
        {...arc}
        style={{ opacity: started, strokeDashoffset: base }}
      />
      <motion.g style={{ opacity: over }}>
        <motion.circle {...arc} style={{ strokeDashoffset: lap }} />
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
            fill={activity.color}
            pointerEvents="none"
            r={STROKE / 2}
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
        "flex items-center gap-3 transition-opacity duration-200 ease-out",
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
      <span
        aria-hidden="true"
        className="flex @max-[17rem]:hidden size-9 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_oklab,var(--goal)_14%,transparent)] text-[color-mix(in_oklab,var(--goal),black_12%)] dark:bg-[color-mix(in_oklab,var(--goal)_22%,transparent)] dark:text-[color-mix(in_oklab,var(--goal),white_30%)] [&_svg]:size-4.5"
      >
        {activity.icon ?? (
          <span className="size-2.5 rounded-full bg-(--goal)" />
        )}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-zinc-500 leading-4 dark:text-zinc-400">
          {activity.label}
        </p>
        <p className="whitespace-nowrap text-xs text-zinc-500 tabular-nums leading-5 dark:text-zinc-400">
          <span className="sr-only">
            {format(value)} of {format(activity.target)} {activity.unit}
          </span>
          <span aria-hidden="true">
            <motion.span className="font-semibold text-base text-zinc-900 dark:text-zinc-50">
              {text}
            </motion.span>{" "}
            / {format(activity.target)}
            {activity.unit === activity.label.toLowerCase()
              ? null
              : ` ${activity.unit}`}
          </span>
        </p>
      </div>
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
          <g key={activity.label} stroke={activity.color}>
            <circle {...at} opacity={0.18} />
            {p > 0 ? (
              <circle
                {...at}
                pathLength={1}
                strokeDasharray={`${p} 2`}
                strokeLinecap="round"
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
          <ul className="flex shrink-0 flex-col gap-3">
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
                "flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-2xl pt-2 pb-1.5 outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-zinc-400",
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
