"use client";

/**
 * @author: @dorianbaffier
 * @description: Event Calendar
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const DAY = 86_400_000;
/** Height of all the weeks together. It never changes. */
const BODY = 480;
const DATE_ROW = 34;
/** A timed event in the open week: its time and two lines of title. */
const CARD = 58;
const EASE =
  "duration-350 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:duration-0";

export type EventColor = "orange" | "rose" | "sky" | "emerald" | "violet";

export interface CalendarEvent {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  start: string;
  /** Last day, for events longer than one. */
  end?: string;
  /** HH:MM. Without it the event takes the whole day. */
  time?: string;
  place?: string;
  color?: EventColor;
}

export interface EventCalendarProps
  extends Omit<ComponentProps<"div">, "children"> {
  events?: CalendarEvent[];
  /** The day open at first, YYYY-MM-DD. */
  defaultDate?: string;
  /** YYYY-MM-DD. The default goes with the demo events, so pass the real one. */
  today?: string;
  locale?: string;
  onSelectEvent?: (event: CalendarEvent) => void;
}

const DEMO: CalendarEvent[] = [
  { id: "1", title: "Office closed", start: "2027-01-01", color: "emerald" },
  {
    id: "2",
    title: "Kickoff",
    start: "2027-01-05",
    time: "10:00",
    place: "Room Nord",
    color: "orange",
  },
  {
    id: "3",
    title: "Lisbon offsite",
    start: "2027-01-11",
    end: "2027-01-14",
    color: "sky",
  },
  {
    id: "4",
    title: "Dinner with Ines",
    start: "2027-01-12",
    time: "19:30",
    place: "Prado",
    color: "rose",
  },
  {
    id: "5",
    title: "Roadmap review",
    start: "2027-01-13",
    time: "09:30",
    place: "Terrace",
    color: "orange",
  },
  {
    id: "6",
    title: "Surf lesson",
    start: "2027-01-13",
    time: "15:00",
    place: "Caparica",
    color: "emerald",
  },
  {
    id: "7",
    title: "Flight home",
    start: "2027-01-14",
    time: "18:10",
    place: "TP 442",
    color: "sky",
  },
  {
    id: "8",
    title: "Dentist",
    start: "2027-01-15",
    time: "08:45",
    place: "Rue Monge",
    color: "rose",
  },
  {
    id: "9",
    title: "Design critique",
    start: "2027-01-15",
    time: "14:00",
    place: "Room Sud",
    color: "orange",
  },
  {
    id: "10",
    title: "Beta launch",
    start: "2027-01-19",
    end: "2027-01-21",
    color: "violet",
  },
  {
    id: "11",
    title: "Press call",
    start: "2027-01-19",
    time: "11:00",
    place: "Video call",
    color: "orange",
  },
  {
    id: "12",
    title: "Climbing",
    start: "2027-01-20",
    time: "18:30",
    place: "Arkose",
    color: "emerald",
  },
  {
    id: "13",
    title: "Retro",
    start: "2027-01-22",
    time: "16:00",
    place: "Room Nord",
    color: "orange",
  },
  { id: "14", title: "Mum’s birthday", start: "2027-01-24", color: "rose" },
  {
    id: "15",
    title: "Hiring panel",
    start: "2027-01-26",
    time: "13:30",
    place: "Room Sud",
    color: "orange",
  },
  {
    id: "16",
    title: "Ski trip",
    start: "2027-01-29",
    end: "2027-01-31",
    color: "sky",
  },
  {
    id: "17",
    title: "Budget sign-off",
    start: "2027-01-07",
    time: "11:30",
    place: "Video call",
    color: "orange",
  },
  {
    id: "18",
    title: "Board prep",
    start: "2027-02-03",
    time: "10:00",
    place: "Room Nord",
    color: "orange",
  },
  {
    id: "19",
    title: "Winter party",
    start: "2027-02-12",
    time: "20:00",
    place: "Le Perchoir",
    color: "rose",
  },
];

const COLORS: Record<EventColor, { chip: string; solid: string }> = {
  orange: {
    chip: "bg-orange-100 text-orange-950 dark:bg-orange-500/20 dark:text-orange-100",
    solid: "bg-orange-500",
  },
  rose: {
    chip: "bg-rose-100 text-rose-950 dark:bg-rose-500/20 dark:text-rose-100",
    solid: "bg-rose-500",
  },
  sky: {
    chip: "bg-sky-100 text-sky-950 dark:bg-sky-500/20 dark:text-sky-100",
    solid: "bg-sky-500",
  },
  emerald: {
    chip: "bg-emerald-100 text-emerald-950 dark:bg-emerald-500/20 dark:text-emerald-100",
    solid: "bg-emerald-500",
  },
  violet: {
    chip: "bg-violet-100 text-violet-950 dark:bg-violet-500/20 dark:text-violet-100",
    solid: "bg-violet-500",
  },
};

const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const toKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** Days since Monday. */
const weekday = (ms: number) => (new Date(ms).getUTCDay() + 6) % 7;

interface Placed {
  event: CalendarEvent;
  from: number;
  span: number;
  lane: number;
  /** Position among the day's timed events. */
  nth: number;
  startsHere: boolean;
}

/** Stacks a week's events so none overlap: long ones first, then by time. */
function placeWeek(events: CalendarEvent[], monday: number) {
  const inWeek = events
    .map((event) => {
      const a = Math.round((toMs(event.start) - monday) / DAY);
      const b = Math.round((toMs(event.end ?? event.start) - monday) / DAY);
      return { event, a, b };
    })
    .filter(({ a, b }) => b >= 0 && a <= 6)
    .sort(
      (x, y) =>
        Number(Boolean(x.event.time)) - Number(Boolean(y.event.time)) ||
        x.a - y.a ||
        y.b - x.b ||
        (x.event.time ?? "").localeCompare(y.event.time ?? "")
    );
  const taken: boolean[][] = [];
  const timed = new Array(7).fill(0);
  let allDay = 0;
  const placed: Placed[] = inWeek.map(({ event, a, b }) => {
    const from = Math.max(0, a);
    const to = Math.min(6, b);
    let lane = 0;
    while (taken[lane]?.slice(from, to + 1).some(Boolean)) {
      lane++;
    }
    taken[lane] ??= new Array(7).fill(false);
    taken[lane].fill(true, from, to + 1);
    if (!event.time) {
      allDay = Math.max(allDay, lane + 1);
    }
    return {
      event,
      from,
      span: to - from + 1,
      lane,
      nth: event.time ? timed[from]++ : 0,
      startsHere: a >= 0,
    };
  });
  return { placed, allDay, most: Math.max(...timed) };
}

const counted = (n: number) => {
  if (n === 0) {
    return "no events";
  }
  return n === 1 ? "1 event" : `${n} events`;
};

function Day({
  day,
  label,
  count,
  hidden,
  picked,
  today,
  muted,
  open,
  ...props
}: Omit<ComponentProps<"button">, "hidden"> & {
  day: string;
  label: string;
  count: number;
  /** Events the row has no room for. */
  hidden: number;
  picked: boolean;
  today: boolean;
  /** In the month before or after. */
  muted: boolean;
  open: boolean;
}) {
  return (
    <button
      aria-current={today ? "date" : undefined}
      aria-label={`${label}, ${counted(count)}`}
      aria-pressed={picked}
      className={cn(
        "flex h-full cursor-pointer items-start gap-1.5 rounded-xl px-1 pt-1.5 text-left text-[13px] tabular-nums outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900/40 focus-visible:ring-inset dark:focus-visible:ring-white/50",
        muted && "text-zinc-400 dark:text-zinc-500",
        !open && "hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
      )}
      data-day={day}
      {...props}
      type="button"
    >
      <span
        className={cn(
          "flex h-6 min-w-6 items-center justify-center rounded-full px-1 font-medium transition-colors duration-150",
          today && "bg-rose-600 text-white",
          picked && "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
        )}
      >
        {Number(day.slice(8))}
      </span>
      {hidden > 0 ? (
        <span className="pt-1 text-xs text-zinc-500 dark:text-zinc-400">
          +{hidden}
        </span>
      ) : null}
    </button>
  );
}

/**
 * How an event is drawn: a card or a wide bar in the open week, and a labelled
 * bar or a thin line in the others.
 */
const SHAPES = {
  card: {
    height: CARD,
    lane: 28,
    box: "rounded-[10px]",
    text: "pt-1.5",
    title: "line-clamp-2",
  },
  wide: {
    height: 24,
    lane: 28,
    box: "rounded-[6px]",
    text: "pt-1",
    title: "truncate",
  },
  bar: {
    height: 20,
    lane: 22,
    box: "rounded-[6px]",
    text: "pt-0.5",
    title: "truncate",
  },
  line: {
    height: 4,
    lane: 6,
    box: "rounded-[2px]",
    text: "pt-0.5 opacity-0",
    title: "truncate",
  },
};
type Shape = keyof typeof SHAPES;

const shapeOf = (event: CalendarEvent, open: boolean, slim: boolean): Shape => {
  if (open) {
    return event.time ? "card" : "wide";
  }
  return slim ? "line" : "bar";
};

function EventBar({
  placed: p,
  shape,
  allDay,
  visible,
  onClick,
}: {
  placed: Placed;
  shape: Shape;
  /** Lanes the week's all-day events take. */
  allDay: number;
  visible: boolean;
  onClick: () => void;
}) {
  const { chip, solid } = COLORS[p.event.color ?? "orange"];
  const look = SHAPES[shape];
  const open = shape === "card" || shape === "wide";
  const top =
    shape === "card"
      ? allDay * look.lane + p.nth * (CARD + 4)
      : p.lane * look.lane;
  return (
    <button
      className={cn(
        "absolute block overflow-hidden text-left transition-[top,height,opacity,border-radius]",
        EASE,
        chip,
        look.box,
        open &&
          "pointer-events-auto cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/50 dark:focus-visible:ring-white/60",
        !p.startsHere && shape !== "line" && "rounded-l-none"
      )}
      onClick={onClick}
      style={{
        left: `calc(${(p.from / 7) * 100}% + 3px)`,
        width: `calc(${(p.span / 7) * 100}% - 6px)`,
        top: DATE_ROW + top,
        height: look.height,
        opacity: visible ? 1 : 0,
      }}
      tabIndex={open ? 0 : -1}
      type="button"
    >
      <span
        className={cn(
          "absolute inset-0 transition-opacity",
          EASE,
          solid,
          shape !== "line" && "opacity-0"
        )}
      />
      <span
        className={cn(
          "block px-2 text-xs transition-opacity duration-200",
          look.text
        )}
      >
        {shape === "card" ? (
          <span className="block tabular-nums opacity-75">{p.event.time}</span>
        ) : null}
        <span className={cn("block font-medium leading-4", look.title)}>
          {p.event.title}
        </span>
      </span>
    </button>
  );
}

/** The open day's events on a phone, where the week is too narrow for cards. */
function DayList({
  events,
  onSelect,
}: {
  events: CalendarEvent[];
  onSelect?: (event: CalendarEvent) => void;
}) {
  return (
    <ul className="absolute inset-x-2 top-14 bottom-1 overflow-y-auto starting:opacity-0 transition-opacity duration-300">
      {events.map((e) => (
        <li key={e.id}>
          <button
            className="flex h-13 w-full cursor-pointer items-center gap-3 rounded-xl px-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 focus-visible:ring-inset dark:focus-visible:ring-white/50"
            onClick={() => onSelect?.(e)}
            type="button"
          >
            <span
              className={cn(
                "h-8 w-1 rounded-full",
                COLORS[e.color ?? "orange"].solid
              )}
            />
            <span className="min-w-0">
              <span className="block truncate font-medium">{e.title}</span>
              <span className="block truncate text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400">
                {[e.time ?? "All day", e.place].filter(Boolean).join(" · ")}
              </span>
            </span>
          </button>
        </li>
      ))}
      {events.length === 0 ? (
        <li className="px-2 pt-3 text-sm text-zinc-500 dark:text-zinc-400">
          Nothing planned.
        </li>
      ) : null}
    </ul>
  );
}

export default function EventCalendar({
  events = DEMO,
  defaultDate = "2027-01-13",
  today = "2027-01-13",
  locale = "en-US",
  onSelectEvent,
  className,
  ...props
}: EventCalendarProps) {
  const [month, setMonth] = useState(() => defaultDate.slice(0, 7));
  const [picked, setPicked] = useState<string | null>(defaultDate);
  const [way, setWay] = useState(1);
  const [narrow, setNarrow] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const moveFocus = useRef<string | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(([e]) =>
      setNarrow(e.contentRect.width < 560)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const first = toMs(`${month}-01`);
  const next = Date.UTC(
    new Date(first).getUTCFullYear(),
    new Date(first).getUTCMonth() + 1,
    1
  );
  const weeks = useMemo(() => {
    const out: number[] = [];
    for (let m = first - weekday(first) * DAY; m < next; m += 7 * DAY) {
      out.push(m);
    }
    return out;
  }, [first, next]);
  const placed = useMemo(
    () => weeks.map((m) => placeWeek(events, m)),
    [events, weeks]
  );

  const openAt = picked
    ? weeks.findIndex((m) => toMs(picked) >= m && toMs(picked) < m + 7 * DAY)
    : -1;
  const dayList = events
    .filter((e) => picked && e.start <= picked && (e.end ?? e.start) >= picked)
    .sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));

  // The open week is as tall as its fullest day, a list of rows when narrow.
  const cards = placed[openAt] ?? { allDay: 0, most: 0 };
  const openHeight = narrow
    ? clamp(70 + dayList.length * 52, 130, 270)
    : clamp(
        DATE_ROW + cards.allDay * 28 + cards.most * (CARD + 4) + 10,
        200,
        270
      );
  const rowHeight =
    openAt < 0 ? BODY / weeks.length : (BODY - openHeight) / (weeks.length - 1);
  const slim = narrow || openAt >= 0;
  const lanesShown = slim ? 3 : Math.floor((rowHeight - DATE_ROW) / 22);

  const f = useMemo(
    () => ({
      month: new Intl.DateTimeFormat(locale, {
        month: "long",
        timeZone: "UTC",
      }),
      full: new Intl.DateTimeFormat(locale, {
        weekday: "long",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      }),
      short: new Intl.DateTimeFormat(locale, {
        weekday: "short",
        timeZone: "UTC",
      }),
    }),
    [locale]
  );

  const flip = (by: 1 | -1) => {
    const d = new Date(first);
    setWay(by);
    setPicked(null);
    setMonth(
      toKey(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + by, 1)).slice(0, 7)
    );
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once the new month is drawn
  useEffect(() => {
    if (moveFocus.current) {
      grid.current
        ?.querySelector<HTMLElement>(`[data-day="${moveFocus.current}"]`)
        ?.focus();
      moveFocus.current = null;
    }
  }, [month]);

  const onKey = (day: string) => (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[
      e.key
    ];
    if (e.key === "Escape") {
      setPicked(null);
    } else if (by) {
      e.preventDefault();
      const to = toKey(toMs(day) + by * DAY);
      const el = grid.current?.querySelector<HTMLElement>(`[data-day="${to}"]`);
      if (el) {
        el.focus();
      } else {
        moveFocus.current = to;
        flip(by > 0 ? 1 : -1);
      }
    }
  };
  // One day takes Tab; the arrows go to the others.
  const rest = today.startsWith(month) ? today : `${month}-01`;
  const stop = picked && openAt >= 0 ? picked : rest;

  const nav =
    "relative flex size-9 cursor-pointer items-center justify-center rounded-full text-zinc-600 outline-none transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:text-zinc-400 dark:focus-visible:ring-white/50 dark:hover:bg-zinc-800 dark:hover:text-white";

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          "w-full overflow-hidden rounded-3xl bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-16px_rgb(0_0_0/0.12)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
          className
        )}
        ref={root}
        {...props}
      >
        <div className="flex items-center gap-1 px-5 pt-4 pb-3">
          <h3
            aria-live="polite"
            className="mr-auto font-semibold text-xl tracking-tight"
          >
            {f.month.format(first)}{" "}
            <span className="font-normal text-zinc-500 dark:text-zinc-400">
              {month.slice(0, 4)}
            </span>
          </h3>
          <button
            aria-label="Previous month"
            className={nav}
            onClick={() => flip(-1)}
            type="button"
          >
            <ChevronLeft className="size-4.5" />
          </button>
          <button
            aria-label="Next month"
            className={nav}
            onClick={() => flip(1)}
            type="button"
          >
            <ChevronRight className="size-4.5" />
          </button>
        </div>
        <div
          aria-hidden
          className="grid grid-cols-7 border-zinc-200 border-b px-2 pb-2 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400"
        >
          {Array.from({ length: 7 }, (_, i) => (
            <span className="px-2.5" key={weeks[0] + i * DAY}>
              {f.short.format(weeks[0] + i * DAY).slice(0, narrow ? 1 : 3)}
            </span>
          ))}
        </div>
        <div
          className="relative overflow-hidden"
          ref={grid}
          style={{ height: BODY }}
        >
          <AnimatePresence custom={way} initial={false} mode="popLayout">
            <motion.div
              animate="here"
              className="absolute inset-0"
              custom={way}
              exit="out"
              initial="in"
              key={month}
              transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
              variants={{
                in: (w: number) => ({ x: w * 32, opacity: 0 }),
                here: { x: 0, opacity: 1 },
                out: (w: number) => ({ x: w * -32, opacity: 0 }),
              }}
            >
              {weeks.map((monday, w) => {
                const open = w === openAt;
                const { placed: list, allDay } = placed[w];
                return (
                  <div
                    className={cn(
                      "relative overflow-hidden border-zinc-100 border-b px-2 transition-[height,background-color] last:border-b-0 dark:border-zinc-800",
                      EASE,
                      open && "bg-zinc-50 dark:bg-zinc-800/40"
                    )}
                    key={monday}
                    style={{ height: open ? openHeight : rowHeight }}
                  >
                    <div className="grid h-full grid-cols-7">
                      {Array.from({ length: 7 }, (_, i) => {
                        const ms = monday + i * DAY;
                        const day = toKey(ms);
                        const on = list.filter(
                          (p) => p.from <= i && i < p.from + p.span
                        );
                        const hidden = open
                          ? 0
                          : on.filter((p) => p.lane >= lanesShown).length;
                        return (
                          <Day
                            count={on.length}
                            day={day}
                            hidden={hidden}
                            key={day}
                            label={f.full.format(ms)}
                            muted={!day.startsWith(month)}
                            onClick={() =>
                              setPicked(picked === day ? null : day)
                            }
                            onKeyDown={onKey(day)}
                            open={open}
                            picked={picked === day}
                            tabIndex={day === stop ? 0 : -1}
                            today={day === today}
                          />
                        );
                      })}
                    </div>
                    <div
                      aria-hidden={!open || narrow}
                      className="pointer-events-none absolute inset-x-2 top-0"
                    >
                      {list.map((p) => (
                        <EventBar
                          allDay={allDay}
                          key={p.event.id}
                          onClick={() => onSelectEvent?.(p.event)}
                          placed={p}
                          shape={shapeOf(p.event, open && !narrow, slim)}
                          visible={open || p.lane < lanesShown}
                        />
                      ))}
                    </div>
                    {open && narrow ? (
                      <DayList
                        events={dayList}
                        key={picked}
                        onSelect={onSelectEvent}
                      />
                    ) : null}
                  </div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
