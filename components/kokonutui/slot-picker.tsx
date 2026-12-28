"use client";

/**
 * @author: @dorianbaffier
 * @description: Slot Picker
 * @version: 2.1.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ArrowRight, Check, Globe } from "lucide-react";
import {
  AnimatePresence,
  motion,
  type Transition,
  useReducedMotion,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";

/**
 * A Notionists face by Zoish (CC0), drawn by DiceBear from the name. It sits
 * over the initials, so they still show if the image can't load.
 */
const face = (name: string) =>
  `url("https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=96&backgroundColor=e5e5e5")`;

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
/** Meetings start on the quarter hour. */
const STEP = 15;
/** Height of one minute on the day rail, in px. */
const PX = 0.8;
const HATCH =
  "repeating-linear-gradient(135deg, currentColor 0 1px, transparent 1px 6px)";

/** Minutes from midnight. */
type Span = [number, number];

export interface SlotDay {
  /** YYYY-MM-DD */
  date: string;
  /** Hours you can be booked, in minutes from midnight, in the guest's time. */
  open: Span;
  /** Meetings already in the calendar. */
  busy: Span[];
}

export interface SlotPickerProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** Who you're booking. `offset` is their clock minus yours, in minutes. */
  host?: { name: string; title?: string; city?: string; offset?: number };
  /** The days on offer. A demo week, starting next Monday, when omitted. */
  days?: SlotDay[];
  /** A time to open with. The demo opens with one already placed. */
  defaultSlot?: { date: string; start: number };
  /** Lengths offered, in minutes. */
  durations?: number[];
  /** The guest's time zone, shown under the rail. */
  timezone?: string;
  onBook?: (slot: { date: string; start: number; minutes: number }) => void;
  className?: string;
}

const h = (hours: number, minutes = 0) => hours * 60 + minutes;

/** The demo's working week, Monday to Friday. Its dates come from today's. */
const DEMO_WEEK: Omit<SlotDay, "date">[] = [
  {
    open: [h(9), h(17)],
    busy: [
      [h(9), h(10)],
      [h(12), h(13, 30)],
      [h(15), h(16)],
    ],
  },
  {
    open: [h(9), h(17)],
    busy: [
      [h(9), h(9, 30)],
      [h(10), h(10, 45)],
      [h(11, 30), h(12)],
      [h(13), h(14)],
      [h(16), h(17)],
    ],
  },
  {
    open: [h(9), h(13)],
    busy: [
      [h(9, 30), h(10)],
      [h(10, 30), h(11)],
      [h(11, 30), h(12)],
      [h(12, 30), h(13)],
    ],
  },
  {
    open: [h(10), h(17)],
    busy: [
      [h(11), h(12)],
      [h(14), h(14, 30)],
      [h(15, 30), h(17)],
    ],
  },
  {
    open: [h(9), h(15)],
    busy: [
      [h(9), h(11)],
      [h(12), h(12, 30)],
    ],
  },
];

/** Where the demo's meeting sits when it opens. */
const DEMO_START = h(10, 30);

const DAY_MS = 86_400_000;

/** Next Monday as YYYY-MM-DD, so the demo week is always still ahead. */
const nextMonday = () => {
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const wait = (8 - now.getDay()) % 7 || 7;
  return new Date(today + wait * DAY_MS).toISOString().slice(0, 10);
};

/** A Monday that holds the week's place on the server. */
const PLACEHOLDER = "2027-01-04";
const never = () => () => undefined;

const weekFrom = (monday: string): SlotDay[] =>
  DEMO_WEEK.map((day, i) => ({
    ...day,
    date: new Date(parse(monday).getTime() + i * DAY_MS)
      .toISOString()
      .slice(0, 10),
  }));

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const parse = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

const longDate = (iso: string) => {
  const date = parse(iso);
  return `${WEEKDAY[date.getUTCDay()]}, ${MONTH[date.getUTCMonth()]} ${date.getUTCDate()}`;
};

/** Minutes into the day, for times that run past midnight. */
const wrapDay = (minutes: number) => ((minutes % 1440) + 1440) % 1440;

const clock = (minutes: number, suffix = true) => {
  const wrapped = wrapDay(minutes);
  const hours = Math.floor(wrapped / 60);
  const mins = wrapped % 60;
  const twelve = hours % 12 || 12;
  const time = mins
    ? `${twelve}:${String(mins).padStart(2, "0")}`
    : `${twelve}`;
  return suffix ? `${time}${hours >= 12 ? "pm" : "am"}` : time;
};

/** "10:30 – 11am", dropping the first am/pm when both ends share it. */
const range = (start: number, minutes: number) => {
  const end = start + minutes;
  const same = wrapDay(start) >= h(12) === wrapDay(end) >= h(12);
  return `${clock(start, !same)} – ${clock(end)}`;
};

const lengthLabel = (minutes: number) => {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  // 1.5 hr reads well; 1.3333 hr does not.
  return minutes % 15 === 0
    ? `${minutes / 60} hr`
    : `${Math.floor(minutes / 60)} hr ${minutes % 60} min`;
};

/** Every quarter hour where the whole meeting fits. */
function startsFor(day: SlotDay, minutes: number) {
  const out: number[] = [];
  for (let t = day.open[0]; t + minutes <= day.open[1]; t += STEP) {
    if (!day.busy.some(([a, b]) => t < b && t + minutes > a)) {
      out.push(t);
    }
  }
  return out;
}

/** The start that fits closest to where the hand is. */
function nearest(starts: number[], target: number) {
  let best: number | null = null;
  for (const s of starts) {
    if (best === null || Math.abs(s - target) < Math.abs(best - target)) {
      best = s;
    }
  }
  return best;
}

function freeMinutes(day: SlotDay) {
  let [reached, close] = day.open;
  let free = 0;
  // In order, so meetings that overlap are only counted once.
  for (const [a, b] of [...day.busy].sort((p, q) => p[0] - q[0])) {
    free += Math.max(0, Math.min(a, close) - reached);
    reached = Math.max(reached, b);
  }
  return free + Math.max(0, close - reached);
}

function DayStrip({
  days,
  dated,
  active,
  minutes,
  onPick,
  spring,
  layoutId,
}: {
  days: SlotDay[];
  /** False until the visitor's date is known. */
  dated: boolean;
  active: number;
  minutes: number;
  onPick: (index: number) => void;
  spring: Transition;
  layoutId: string;
}) {
  return (
    <div className="mt-4 grid grid-cols-5 gap-1">
      {days.map((d, i) => {
        const date = parse(d.date);
        const full = startsFor(d, minutes).length === 0;
        // Whole and half hours read better than 4.25h.
        const halves = Math.floor(freeMinutes(d) / 30);
        const free = `${Math.floor(halves / 2) || ""}${halves % 2 ? "½" : ""}`;
        return (
          <button
            aria-pressed={i === active}
            className={cn(
              "relative flex flex-col items-center rounded-2xl py-2 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:cursor-not-allowed",
              i !== active && "hover:bg-zinc-50 dark:hover:bg-zinc-800"
            )}
            disabled={full}
            key={d.date}
            onClick={() => onPick(i)}
            type="button"
          >
            {i === active && (
              <motion.span
                className="absolute inset-0 rounded-2xl border border-zinc-900 dark:border-zinc-100"
                layoutId={layoutId}
                transition={spring}
              />
            )}
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {WEEKDAY[date.getUTCDay()]}
            </span>
            <span
              className={cn(
                "font-semibold text-lg tabular-nums leading-tight",
                !dated && "invisible",
                full
                  ? "text-zinc-300 dark:text-zinc-700"
                  : "text-zinc-900 dark:text-zinc-100"
              )}
            >
              {date.getUTCDate()}
            </span>
            <span
              className={cn(
                "text-[10px] tabular-nums leading-[14px]",
                full
                  ? "text-zinc-400 dark:text-zinc-600"
                  : "text-emerald-700 dark:text-emerald-400"
              )}
            >
              {full ? "Full" : `${free || 0}h free`}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** A meeting already in the calendar, or the hours outside the day. */
function Blocked({
  span,
  from,
  label,
}: {
  span: Span;
  from: number;
  label?: string;
}) {
  const height = (span[1] - span[0]) * PX;
  return (
    <div
      className={cn(
        "absolute inset-x-0 overflow-hidden text-zinc-200 dark:text-zinc-700",
        label &&
          "rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-800"
      )}
      style={{
        top: (span[0] - from) * PX,
        height,
        backgroundImage: HATCH,
      }}
    >
      {label && height >= 20 && (
        <span className="absolute top-1 left-2 font-medium text-[10px] text-zinc-500 leading-3 dark:text-zinc-400">
          {label}
        </span>
      )}
    </div>
  );
}

function ConfirmBar({
  day,
  start,
  minutes,
  host,
  booked,
  onConfirm,
  fade,
}: {
  day: SlotDay | undefined;
  start: number | null;
  minutes: number;
  host: NonNullable<SlotPickerProps["host"]>;
  booked: boolean;
  onConfirm: () => void;
  fade: Transition;
}) {
  const hostTime =
    start !== null && host.offset
      ? `${clock(start + host.offset)} for ${host.name.split(" ")[0]}${host.city ? ` in ${host.city}` : ""}`
      : null;
  return (
    <div className="mt-4 flex items-center gap-3 border-zinc-100 border-t pt-4 dark:border-zinc-800">
      <div className="relative h-9 min-w-0 flex-1 overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute inset-0 flex flex-col justify-center leading-tight"
            exit={{ opacity: 0, y: -8 }}
            initial={{ opacity: 0, y: 8 }}
            key={start === null ? "none" : "some"}
            transition={fade}
          >
            {start === null || !day ? (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Click a free gap, then drag it to move.
              </p>
            ) : (
              <>
                <p className="truncate font-medium text-sm text-zinc-900 tabular-nums dark:text-zinc-100">
                  {longDate(day.date)} · {range(start, minutes)}
                </p>
                {hostTime && (
                  <p
                    className="truncate text-xs text-zinc-500 tabular-nums dark:text-zinc-400"
                    title={hostTime}
                  >
                    {hostTime}
                  </p>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <button
        className={cn(
          "flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 font-medium text-xs outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 dark:focus-visible:ring-offset-zinc-900",
          booked
            ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950"
            : "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
        )}
        disabled={start === null}
        onClick={onConfirm}
        type="button"
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-1.5"
            exit={{ opacity: 0, y: -6 }}
            initial={{ opacity: 0, y: 6 }}
            key={booked ? "booked" : "confirm"}
            transition={fade}
          >
            {booked ? (
              <>
                <Check aria-hidden className="size-3.5" strokeWidth={2.5} />
                Booked
              </>
            ) : (
              <>
                Confirm
                <ArrowRight aria-hidden className="size-3.5" />
              </>
            )}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
}

/**
 * Booking a meeting on a real day rail. Click a free gap and the meeting
 * lands there; drag it and it hops over what's already booked instead of
 * sliding under it. Change the length and it grows in place, moving only
 * if it no longer fits.
 */
export default function SlotPicker({
  host = {
    name: "Lena Ortiz",
    title: "Product walkthrough",
    city: "Lisbon",
    offset: 300,
  },
  days: daysProp,
  defaultSlot,
  durations = [30, 60, 90],
  timezone = "Eastern Time, New York",
  onBook,
  className,
  ...props
}: SlotPickerProps) {
  // The server can't know the visitor's date, so it draws the week without
  // its day numbers and the browser fills them in.
  const monday = useSyncExternalStore(never, nextMonday, () => null);
  const days = useMemo(
    () => daysProp ?? weekFrom(monday ?? PLACEHOLDER),
    [daysProp, monday]
  );
  const [minutes, setMinutes] = useState(durations[0] ?? 30);
  const [dayIndex, setDayIndex] = useState(() =>
    Math.max(
      0,
      days.findIndex((d) => d.date === defaultSlot?.date)
    )
  );
  const [start, setStart] = useState<number | null>(
    defaultSlot?.start ?? (daysProp ? null : DEMO_START)
  );
  const [ghost, setGhost] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [booked, setBooked] = useState(false);
  const railRef = useRef<HTMLDivElement>(null);
  const meetingRef = useRef<HTMLButtonElement>(null);
  // Scopes the sliding highlights, so two pickers on a page don't share them.
  const layoutScope = useId();
  const grabRef = useRef(0);
  // The pointer that owns the drag; other fingers are ignored.
  const pointerRef = useRef<number | null>(null);
  const reduceMotion = Boolean(useReducedMotion());

  const day = days[dayIndex];
  const starts = day ? startsFor(day, minutes) : [];
  const from = Math.min(...days.map((d) => d.open[0]));
  const to = Math.max(...days.map((d) => d.open[1]));
  const hours: number[] = [];
  for (let t = Math.ceil(from / 60) * 60; t <= to; t += 60) {
    hours.push(t);
  }

  const spring = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, duration: 0.35, bounce: 0 };
  const fade = { duration: reduceMotion ? 0 : 0.18, ease: EASE_OUT };

  /** Minutes on the rail under the pointer. */
  const minuteAt = (event: PointerEvent) => {
    const rect = railRef.current?.getBoundingClientRect();
    return rect ? from + (event.clientY - rect.top) / PX : from;
  };

  const place = (next: number | null) => {
    setStart(next);
    setBooked(false);
  };

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || pointerRef.current !== null) {
      return;
    }
    pointerRef.current = event.pointerId;
    const at = minuteAt(event);
    const onBlock = start !== null && at >= start && at <= start + minutes;
    // Grab the meeting where you held it; a click elsewhere drops it there.
    grabRef.current = onBlock && start !== null ? at - start : minutes / 2;
    if (!onBlock) {
      place(nearest(starts, at - minutes / 2));
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    setGhost(null);
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (pointerRef.current === event.pointerId) {
      pointerRef.current = null;
      setDragging(false);
    }
  };

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging && pointerRef.current !== event.pointerId) {
      return;
    }
    const at = minuteAt(event);
    if (dragging) {
      const next = nearest(starts, at - grabRef.current);
      if (next !== start) {
        place(next);
      }
      return;
    }
    const over = start !== null && at >= start && at <= start + minutes;
    setGhost(
      event.pointerType === "mouse" && !over && !booked
        ? nearest(starts, at - minutes / 2)
        : null
    );
  };

  const onKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (start === null) {
      return;
    }
    const index = starts.indexOf(start);
    const moves: Record<string, number | undefined> = {
      ArrowUp: starts[Math.max(0, index - 1)],
      ArrowDown: starts[Math.min(starts.length - 1, index + 1)],
      Home: starts[0],
      End: starts.at(-1),
    };
    if (event.key in moves) {
      event.preventDefault();
      place(moves[event.key] ?? start);
    }
  };

  const pickMinutes = (next: number) => {
    setMinutes(next);
    if (day && start !== null) {
      // Grow in place when it fits; otherwise move to the closest gap.
      const fits = startsFor(day, next);
      place(fits.includes(start) ? start : nearest(fits, start));
    }
  };

  // Keyboard way in before anything is placed: Enter or Space on the rail
  // drops the meeting in the first free gap, then the arrows move it.
  const placeFirst = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.detail !== 0 || starts.length === 0) {
      return;
    }
    place(starts[0]);
    requestAnimationFrame(() => meetingRef.current?.focus());
  };

  const pickDay = (index: number) => {
    setDayIndex(index);
    // The time you had comes along, or the closest one free that day.
    const next = days[index];
    place(
      start === null || !next ? null : nearest(startsFor(next, minutes), start)
    );
  };

  const initials = host.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2);

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-sm rounded-[28px] bg-white p-5 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
        className
      )}
    >
      <div className="flex items-center gap-3">
        <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-sky-100 font-medium text-sky-700 text-xs dark:bg-sky-500/15 dark:text-sky-300">
          {initials}
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-center bg-cover"
            style={{ backgroundImage: face(host.name) }}
          />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <p
            className="truncate font-medium text-sm text-zinc-900 dark:text-zinc-100"
            title={host.title}
          >
            {host.title}
          </p>
          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
            with {host.name}
          </p>
        </div>
      </div>

      <div className="mt-4 flex rounded-full bg-zinc-100 p-0.5 dark:bg-zinc-800">
        {durations.map((d) => (
          <button
            aria-pressed={d === minutes}
            className={cn(
              "relative z-10 h-8 flex-1 rounded-full font-medium text-xs tabular-nums outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400",
              d === minutes
                ? "text-zinc-900 dark:text-zinc-50"
                : "text-zinc-600 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
            )}
            key={d}
            onClick={() => pickMinutes(d)}
            type="button"
          >
            {d === minutes && (
              <motion.span
                className="absolute inset-0 -z-10 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.08)] dark:bg-zinc-700"
                layoutId={`${layoutScope}-length`}
                transition={spring}
              />
            )}
            {lengthLabel(d)}
          </button>
        ))}
      </div>

      <DayStrip
        active={dayIndex}
        dated={daysProp !== undefined || monday !== null}
        days={days}
        layoutId={`${layoutScope}-day`}
        minutes={minutes}
        onPick={pickDay}
        spring={spring}
      />

      {/* The day: hour lines, what's taken, and the meeting you're placing. */}
      <div className="mt-4 flex gap-2">
        <div
          aria-hidden="true"
          className="relative w-9 shrink-0"
          style={{ height: (to - from) * PX }}
        >
          {hours.map((t) => (
            <span
              className="absolute right-0 -translate-y-1/2 text-[10px] text-zinc-500 tabular-nums dark:text-zinc-400"
              key={t}
              style={{ top: (t - from) * PX }}
            >
              {clock(t)}
            </span>
          ))}
        </div>
        <div
          className={cn(
            "relative flex-1 touch-none select-none",
            dragging ? "cursor-grabbing" : "cursor-pointer"
          )}
          onLostPointerCapture={endDrag}
          onPointerCancel={endDrag}
          onPointerDown={onDown}
          onPointerLeave={() => setGhost(null)}
          onPointerMove={onMove}
          onPointerUp={endDrag}
          ref={railRef}
          style={{ height: (to - from) * PX }}
        >
          {start === null && (
            <button
              aria-label={`${day ? longDate(day.date) : "Day"}: no time picked. Press Enter to place a ${lengthLabel(minutes)} meeting in the first free gap.`}
              className="pointer-events-none absolute inset-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
              onClick={placeFirst}
              type="button"
            />
          )}
          {hours.map((t) => (
            <span
              className="absolute inset-x-0 border-zinc-100 border-t dark:border-zinc-800"
              key={t}
              style={{ top: (t - from) * PX }}
            />
          ))}
          {day && day.open[0] > from && (
            <Blocked from={from} span={[from, day.open[0]]} />
          )}
          {day && day.open[1] < to && (
            <Blocked from={from} span={[day.open[1], to]} />
          )}
          {day?.busy.map((span) => (
            <Blocked
              from={from}
              key={`${day.date}-${span[0]}`}
              label="Busy"
              span={span}
            />
          ))}

          {ghost !== null && start !== ghost && (
            <div
              className="pointer-events-none absolute inset-x-0 rounded-lg border border-sky-400 border-dashed bg-sky-50/60 dark:border-sky-500/60 dark:bg-sky-500/10"
              style={{ top: (ghost - from) * PX, height: minutes * PX }}
            >
              <span className="absolute top-1 left-2 font-medium text-[10px] text-sky-700 tabular-nums leading-3 dark:text-sky-300">
                {range(ghost, minutes)}
              </span>
            </div>
          )}

          {start !== null && (
            <motion.div
              animate={{ y: (start - from) * PX, height: minutes * PX }}
              className="absolute inset-x-0 top-0"
              initial={{ y: (start - from) * PX, height: minutes * PX }}
              key={dayIndex}
              transition={spring}
            >
              <button
                aria-label={`${longDate(day?.date ?? "")}, ${range(start, minutes)}. Arrow keys move it.`}
                className={cn(
                  "flex h-full w-full items-start gap-1 overflow-hidden rounded-lg px-2 py-1 text-left font-medium text-[11px] tabular-nums leading-4 outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900",
                  booked
                    ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950"
                    : "bg-sky-600 text-white shadow-[0_1px_2px_rgb(2_132_199/0.3)] dark:bg-sky-500 dark:text-sky-950",
                  !(booked || dragging) && "cursor-grab"
                )}
                onKeyDown={onKey}
                ref={meetingRef}
                type="button"
              >
                {booked && (
                  <Check
                    aria-hidden
                    className="mt-0.5 size-3 shrink-0"
                    strokeWidth={3}
                  />
                )}
                <span className="truncate">{range(start, minutes)}</span>
              </button>
            </motion.div>
          )}
        </div>
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
        <Globe aria-hidden className="size-3" />
        {timezone}
      </p>

      <ConfirmBar
        booked={booked}
        day={day}
        fade={fade}
        host={host}
        minutes={minutes}
        onConfirm={() => {
          if (!day || start === null || booked) {
            return;
          }
          onBook?.({ date: day.date, start, minutes });
          setBooked(true);
        }}
        start={start}
      />
    </div>
  );
}
