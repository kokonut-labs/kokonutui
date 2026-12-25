"use client";

/**
 * @author: @dorianbaffier
 * @description: Opening Hours
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface DayHours {
  day: string;
  open: boolean;
  /** Hours in 24h time. Half hours are .5. Kept while the day is closed. */
  from: number;
  to: number;
}

export interface OpeningHoursProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "title"> {
  title?: string;
  value?: DayHours[];
  defaultValue?: DayHours[];
  onValueChange?: (value: DayHours[]) => void;
  /** First hour on the track. */
  min?: number;
  /** Last hour on the track. Past 24 is after midnight: 26 is 2am. */
  max?: number;
  /** Writes an hour, such as 13.5, the way your readers expect. */
  formatTime?: (hour: number) => string;
}

const STEP = 0.5;
const SHORTEST = 2;
const HEIGHT = 28;
const SPRING = { type: "spring", stiffness: 420, damping: 36 } as const;
const INSTANT = { duration: 0 } as const;

const DEMO_WEEK: DayHours[] = [
  { day: "Monday", open: true, from: 9, to: 17 },
  { day: "Tuesday", open: true, from: 9, to: 17 },
  { day: "Wednesday", open: true, from: 13, to: 20.5 },
  { day: "Thursday", open: true, from: 9, to: 17 },
  { day: "Friday", open: true, from: 9, to: 14 },
  { day: "Saturday", open: false, from: 10, to: 15 },
  { day: "Sunday", open: false, from: 10, to: 15 },
];

const clock = (hours: number) => {
  const h = Math.floor(hours);
  const m = hours % 1 ? ":30" : "";
  return `${h % 12 || 12}${m}${h >= 12 && h < 24 ? "pm" : "am"}`;
};
const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));

function DayRow({
  value,
  min,
  max,
  format,
  onChange,
}: {
  value: DayHours;
  min: number;
  max: number;
  format: (hour: number) => string;
  onChange: (next: DayHours) => void;
}) {
  const lane = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    from: number;
    to: number;
    end: "from" | "to";
    moved: boolean;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const { open, from, to, day } = value;
  const pct = (hour: number) => ((hour - min) / (max - min)) * 100;

  const down = (event: PointerEvent<HTMLButtonElement>) => {
    if (!open || event.button !== 0) {
      return;
    }
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      from,
      to,
      end: event.clientX < box.left + box.width / 2 ? "from" : "to",
      moved: false,
    };
  };
  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    const width = lane.current?.offsetWidth;
    if (!(d && width)) {
      return;
    }
    const dx = event.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 4) {
      return;
    }
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
    }
    const by = Math.round((dx / width) * ((max - min) / STEP)) * STEP;
    const next =
      d.end === "to"
        ? { ...value, to: clamp(d.to + by, d.from + SHORTEST, max) }
        : { ...value, from: clamp(d.from + by, min, d.to - SHORTEST) };
    if (next.from !== from || next.to !== to) {
      onChange(next);
    }
  };
  const key = (event: KeyboardEvent<HTMLButtonElement>) => {
    const by = { ArrowRight: STEP, ArrowLeft: -STEP }[event.key];
    if (!(by && open)) {
      return;
    }
    event.preventDefault();
    onChange(
      event.shiftKey
        ? { ...value, from: clamp(from + by, min, to - SHORTEST) }
        : { ...value, to: clamp(to + by, from + SHORTEST, max) }
    );
  };

  return (
    <div className="flex h-11 items-center gap-2 sm:gap-3">
      <span
        className={cn(
          "w-9 text-[14.5px] transition-colors duration-200",
          open
            ? "text-zinc-900 dark:text-zinc-100"
            : "text-zinc-500 dark:text-zinc-400"
        )}
      >
        {day.slice(0, 3)}
      </span>
      <div
        className="relative h-7 min-w-0 flex-1 rounded-full bg-[position:0_50%] bg-[radial-gradient(circle,var(--color-zinc-300)_1px,transparent_1.2px)] dark:bg-[radial-gradient(circle,var(--color-zinc-700)_1px,transparent_1.2px)]"
        ref={lane}
        style={{ backgroundSize: `${200 / (max - min)}% 100%` }}
      >
        <motion.button
          animate={{
            left: open ? `${pct(from)}%` : "0%",
            width: open ? `${pct(to) - pct(from)}%` : "0%",
          }}
          aria-checked={open}
          aria-description={
            open
              ? "Left and right arrows change closing time, with Shift opening time"
              : undefined
          }
          aria-label={`${day}, ${open ? `${format(from)} to ${format(to)}` : "closed"}`}
          className={cn(
            "group/bar absolute inset-y-0 min-w-12 touch-pan-y rounded-full outline-none transition-colors duration-250 after:absolute after:inset-x-0 after:-inset-y-2 focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900",
            open
              ? "cursor-pointer bg-sky-600 focus-visible:ring-sky-600 dark:bg-sky-500 dark:focus-visible:ring-sky-400"
              : "cursor-pointer bg-zinc-300 focus-visible:ring-zinc-900 dark:bg-zinc-600 dark:focus-visible:ring-zinc-100"
          )}
          initial={false}
          onClick={() => {
            const moved = drag.current?.moved;
            drag.current = null;
            if (!moved) {
              onChange({ ...value, open: !open });
            }
          }}
          onKeyDown={key}
          onLostPointerCapture={() => setDragging(false)}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onPointerDown={down}
          onPointerMove={move}
          role="switch"
          transition={dragging ? INSTANT : SPRING}
          type="button"
        >
          {/* The opening edge: a grip, only while the day is open. */}
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1/2 left-0 h-full w-5 -translate-y-1/2 cursor-ew-resize transition-opacity duration-200",
              open ? "opacity-100" : "pointer-events-none opacity-0"
            )}
          >
            <span className="absolute top-1/2 left-2 h-3 w-[2.5px] -translate-y-1/2 rounded-full bg-white/60 transition-colors duration-150 group-hover/bar:bg-white" />
          </span>
          {/* The thumb: the switch's knob, and the closing edge. */}
          <motion.span
            animate={{
              left: open ? "100%" : "0%",
              x: open ? -(HEIGHT - 3) : 3,
            }}
            aria-hidden="true"
            className={cn(
              "absolute top-[3px] size-[22px] rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.2),0_2px_5px_rgb(0_0_0/0.08)]",
              open && "cursor-ew-resize"
            )}
            initial={false}
            transition={dragging ? INSTANT : SPRING}
          />
        </motion.button>
      </div>
      <span
        className={cn(
          "w-[114px] whitespace-nowrap text-right text-[13.5px] tabular-nums transition-colors duration-200",
          open
            ? "text-zinc-900 dark:text-zinc-100"
            : "text-zinc-500 dark:text-zinc-400"
        )}
      >
        {open ? `${format(from)} – ${format(to)}` : "Closed"}
      </span>
    </div>
  );
}

/**
 * Weekly hours where the switch is the time bar. Turning a day on stretches
 * the track over its hours; drag either end to change them, tap to close.
 */
export default function OpeningHours({
  title = "Opening hours",
  value: controlled,
  defaultValue = DEMO_WEEK,
  onValueChange,
  min = 6,
  max = 22,
  formatTime = clock,
  className,
  ...props
}: OpeningHoursProps) {
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const total = value.reduce((sum, d) => sum + (d.open ? d.to - d.from : 0), 0);

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn(
          "w-full max-w-[440px] rounded-[28px] bg-white p-5 pb-3 ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10",
          className
        )}
      >
        <div className="mb-2 flex items-baseline justify-between">
          <p className="font-semibold text-[16px] text-zinc-900 tracking-tight dark:text-zinc-50">
            {title}
          </p>
          <p className="text-[13.5px] text-zinc-500 tabular-nums dark:text-zinc-400">
            {total} hours a week
          </p>
        </div>
        {value.map((day, i) => (
          <DayRow
            format={formatTime}
            key={day.day}
            max={max}
            min={min}
            onChange={(next) => {
              const week = value.map((d, j) => (i === j ? next : d));
              setInner(week);
              onValueChange?.(week);
            }}
            value={day}
          />
        ))}
      </div>
    </MotionConfig>
  );
}
