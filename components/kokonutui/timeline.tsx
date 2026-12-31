"use client";

/**
 * @author: @dorianbaffier
 * @description: Timeline
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { BusFront, Footprints, TrainFront } from "lucide-react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

/** Height of a stop, and of the trip to the next one. */
const STOP = 60;
const LEG = 52;
const RAIL = 72;
const HANDLE = 28;

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=900&h=420&fit=crop&q=75`;

export interface Leg {
  by: "walk" | "subway" | "bus";
  /** Such as a line or a stop. */
  label?: string;
  /** Any CSS colour, for a line that has its own. */
  color?: string;
}

export interface Stop {
  id: string;
  title: string;
  place: string;
  /** Minutes from midnight. */
  start: number;
  end: number;
  image: string;
  /** How you get to the next stop. */
  leg?: Leg;
}

export interface TimelineProps extends Omit<ComponentProps<"div">, "children"> {
  stops?: Stop[];
  /** Minutes from midnight. */
  defaultTime?: number;
  onTimeChange?: (minutes: number) => void;
}

const DEMO: Stop[] = [
  {
    id: "hanok",
    title: "Hanok village",
    place: "Before the crowds",
    start: 660,
    end: 780,
    image: photo("1548115184-bc6544d06a58"),
    leg: { by: "walk", label: "Back lanes" },
  },
  {
    id: "lunch",
    title: "Bibimbap lunch",
    place: "Table for two, by the window",
    start: 800,
    end: 870,
    image: photo("1590301157890-4810ed352733"),
    leg: { by: "subway", label: "Line 3", color: "#ef7c1c" },
  },
  {
    id: "stream",
    title: "Cheonggyecheon",
    place: "Walk the stream, east to west",
    start: 895,
    end: 1020,
    image: photo("1601621915196-2621bfb0cd6e"),
    leg: { by: "bus", label: "Bus 01", color: "#2f8f4e" },
  },
  {
    id: "bbq",
    title: "Barbecue alley",
    place: "No bookings, get there early",
    start: 1055,
    end: 1170,
    image: photo("1517154421773-0529f29ea451"),
    leg: { by: "subway", label: "Line 4", color: "#0ea5e0" },
  },
  {
    id: "view",
    title: "City lights",
    place: "Last lift down at 23:00",
    start: 1210,
    end: 1320,
    image: photo("1546874177-9e664107314e"),
  },
];

const ICONS = { walk: Footprints, subway: TrainFront, bus: BusFront };
const BY = { walk: "Walk", subway: "Subway", bus: "Bus" };
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const clock = (m: number) =>
  `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
const length = (m: number) => {
  const h = Math.floor(m / 60);
  const rest = Math.round(m % 60);
  return (
    [h ? `${h} h` : "", rest ? `${rest} min` : ""].filter(Boolean).join(" ") ||
    "0 min"
  );
};

/** A stop's stretch of the line and the way on: solid, or dots for a walk. */
function Track({ row, leg, past }: { row: number; leg?: Leg; past: boolean }) {
  const top = row * (STOP + LEG);
  const grey = past
    ? "bg-zinc-900 dark:bg-zinc-100"
    : "bg-zinc-200 dark:bg-zinc-700";
  return (
    <div>
      <span
        className={cn("absolute w-1.5 -translate-x-1/2 rounded-full", grey)}
        style={{ left: RAIL, top, height: STOP }}
      />
      {leg ? (
        <span
          className={cn(
            "absolute -translate-x-1/2",
            leg.by === "walk"
              ? "w-1 bg-[length:4px_8.4px] bg-[radial-gradient(circle,currentColor_2px,transparent_2.3px)]"
              : ["w-1.5 rounded-full", grey],
            past
              ? "text-zinc-900 dark:text-zinc-100"
              : "text-zinc-300 dark:text-zinc-600"
          )}
          style={{
            left: RAIL,
            top: top + STOP + 5,
            height: LEG - 10,
            backgroundColor: past && leg.by !== "walk" ? leg.color : undefined,
          }}
        />
      ) : null}
    </div>
  );
}

function Row({
  stop: s,
  row,
  now,
  there,
  riding,
  trip,
  onPick,
}: {
  stop: Stop;
  row: number;
  now: number;
  /** The clock is in this stop, or on the way out of it. */
  there: boolean;
  riding: boolean;
  /** Minutes to the next stop. */
  trip: number;
  onPick: () => void;
}) {
  const Icon = s.leg ? ICONS[s.leg.by] : null;
  const quiet = "text-zinc-500 dark:text-zinc-400";
  const strong = "text-zinc-900 dark:text-zinc-100";
  return (
    <li
      className="absolute inset-x-0"
      style={{ top: row * (STOP + LEG), height: STOP }}
    >
      <button
        aria-current={there ? "time" : undefined}
        className="group/stop flex h-full w-full cursor-pointer items-stretch rounded-xl text-left outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/50"
        onClick={onPick}
        type="button"
      >
        <span
          className={cn(
            "shrink-0 pt-0.5 text-[13px] tabular-nums leading-5 transition-colors duration-200",
            there ? strong : quiet
          )}
          style={{ width: RAIL - 24 }}
        >
          {clock(s.start)}
        </span>
        <span className="min-w-0 flex-1 pl-15">
          <span
            className={cn(
              "block truncate font-medium text-[15px] text-zinc-700 leading-6 transition-colors duration-200 group-hover/stop:text-zinc-900 dark:text-zinc-300 dark:group-hover/stop:text-white",
              there && strong,
              now > s.end && quiet
            )}
          >
            {s.title}
          </span>
          <span className={cn("block truncate text-[13px]", quiet)}>
            {s.place}
          </span>
        </span>
      </button>
      {s.leg && Icon ? (
        <p
          className={cn(
            "absolute right-0 flex items-center gap-1.5 text-[13px] tabular-nums leading-5 transition-colors duration-200",
            riding ? strong : quiet
          )}
          style={{ left: RAIL + 36, top: STOP + LEG / 2 - 10 }}
        >
          <Icon aria-hidden className="size-3.5 shrink-0" />
          <span className="sr-only">{BY[s.leg.by]}</span>
          {s.leg.color ? (
            <span
              className="truncate rounded-full px-1.5 font-medium text-white text-xs leading-4.5"
              style={{ background: s.leg.color }}
            >
              {s.leg.label}
            </span>
          ) : (
            <span className="truncate">{s.leg.label}</span>
          )}
          <span className="shrink-0">{length(trip)}</span>
        </p>
      ) : null}
    </li>
  );
}

export default function Timeline({
  stops = DEMO,
  defaultTime = 950,
  onTimeChange,
  className,
  ...props
}: TimelineProps) {
  const first = stops[0].start;
  const last = stops.at(-1)?.end ?? first;
  const time = useMotionValue(defaultTime);
  const [now, setNow] = useState(defaultTime);
  const [held, setHeld] = useState(false);
  const rail = useRef<HTMLDivElement>(null);
  const run = useRef<ReturnType<typeof animate> | null>(null);

  // Time runs down the page at two speeds: within a stop, and between stops.
  const marks = useMemo(
    () =>
      stops.flatMap((s, i) => {
        const y = i * (STOP + LEG);
        return [
          { t: s.start, y },
          { t: s.end, y: y + STOP },
        ];
      }),
    [stops]
  );
  const yOf = (t: number) => {
    const i = clamp(
      marks.findIndex((m) => m.t >= t),
      1,
      marks.length - 1
    );
    const [a, b] = [marks[i - 1], marks[i]];
    return a.y + ((clamp(t, a.t, b.t) - a.t) / (b.t - a.t || 1)) * (b.y - a.y);
  };
  const tOf = (y: number) => {
    const i = clamp(
      marks.findIndex((m) => m.y >= y),
      1,
      marks.length - 1
    );
    const [a, b] = [marks[i - 1], marks[i]];
    return a.t + ((clamp(y, a.y, b.y) - a.y) / (b.y - a.y || 1)) * (b.t - a.t);
  };
  const y = useTransform(time, yOf);
  const total = marks.at(-1)?.y ?? 0;

  useMotionValueEvent(time, "change", (t) => setNow(Math.round(t)));
  useEffect(() => () => run.current?.stop(), []);

  const at = stops.reduce((k, s, i) => (now >= s.start ? i : k), 0);
  const stop = stops[at];
  const going = now > stop.end && at < stops.length - 1;
  const next = stops[at + 1];
  const shown = going && now > (stop.end + next.start) / 2 ? at + 1 : at;

  const goTo = (t: number) => {
    run.current?.stop();
    const to = clamp(t, first, last);
    onTimeChange?.(Math.round(to));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      time.set(to);
      return;
    }
    // Travel the line, not the clock: a long gap shouldn't fly by.
    const from = yOf(time.get());
    run.current = animate(from, yOf(to), {
      type: "spring",
      visualDuration: 0.5,
      bounce: 0,
      onUpdate: (v) => time.set(tOf(clamp(v, 0, total))),
    });
  };

  const track = (e: PointerEvent) => {
    const box = rail.current?.getBoundingClientRect();
    if (box) {
      time.set(Math.round(tOf(clamp(e.clientY - box.top, 0, total)) / 5) * 5);
    }
  };

  const onKey = (e: KeyboardEvent) => {
    const by = {
      ArrowUp: -5,
      ArrowLeft: -5,
      ArrowDown: 5,
      ArrowRight: 5,
      PageUp: -60,
      PageDown: 60,
    }[e.key];
    if (by) {
      e.preventDefault();
      run.current?.stop();
      const t = clamp(Math.round(time.get() / 5) * 5 + by, first, last);
      time.set(t);
      onTimeChange?.(t);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      goTo(e.key === "Home" ? first : last);
    }
  };

  const status = () => {
    if (going) {
      return `${BY[stop.leg?.by ?? "walk"]} to ${next.title}, there in ${length(next.start - now)}`;
    }
    return now >= last
      ? "That’s the day"
      : `Here for another ${length(stop.end - now)}`;
  };

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-md overflow-hidden rounded-3xl bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-16px_rgb(0_0_0/0.12)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
        className
      )}
      {...props}
    >
      <div className="p-2">
        <div
          aria-hidden
          className="relative h-44 overflow-hidden rounded-2xl bg-zinc-200 dark:bg-zinc-800"
        >
          {stops.map((s, i) => (
            <div
              className={cn(
                "absolute inset-0 bg-center bg-cover transition-opacity duration-350 ease-out",
                i === shown ? "opacity-100" : "opacity-0"
              )}
              key={s.id}
              style={{ backgroundImage: `url(${s.image})` }}
            />
          ))}
          <div className="absolute inset-0 rounded-2xl outline-1 outline-black/10 -outline-offset-1 dark:outline-white/10" />
        </div>
        <div className="px-3 pt-3.5 pb-1">
          <h3 className="font-semibold text-lg tracking-tight">
            {going ? "On the way" : stop.title}
          </h3>
          <p className="truncate text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
            {status()}
          </p>
        </div>
      </div>
      <div className="relative px-5 pt-4 pb-8">
        <div className="relative" ref={rail} style={{ height: total }}>
          {/* The line: grey for later, drawn over as the day goes by. */}
          {[false, true].map((past) => (
            <motion.div
              aria-hidden
              className="absolute inset-x-0 top-0 overflow-hidden"
              key={String(past)}
              style={past ? { height: y } : { height: total }}
            >
              {stops.map((s, i) => (
                <Track key={s.id} leg={s.leg} past={past} row={i} />
              ))}
            </motion.div>
          ))}
          <ol>
            {stops.map((s, i) => (
              <Row
                key={s.id}
                now={now}
                onPick={() => goTo(s.start)}
                riding={i === at && going}
                row={i}
                stop={s}
                there={i === at && !going}
                trip={stops[i + 1] ? stops[i + 1].start - s.end : 0}
              />
            ))}
          </ol>
          <motion.div
            aria-label="Time of day"
            aria-orientation="vertical"
            aria-valuemax={last}
            aria-valuemin={first}
            aria-valuenow={now}
            aria-valuetext={`${clock(now)}, ${going ? `on the way to ${next.title}` : stop.title}`}
            className="group/clock absolute top-0 z-10 flex cursor-grab touch-none select-none items-center rounded-full outline-none before:absolute before:-inset-2 active:cursor-grabbing"
            onKeyDown={onKey}
            onPointerCancel={() => setHeld(false)}
            onPointerDown={(e) => {
              if (e.button === 0) {
                run.current?.stop();
                e.currentTarget.setPointerCapture(e.pointerId);
                setHeld(true);
              }
            }}
            onPointerMove={(e) => held && track(e)}
            onPointerUp={() => {
              setHeld(false);
              onTimeChange?.(Math.round(time.get()));
            }}
            role="slider"
            style={{ y, left: RAIL, height: HANDLE, marginTop: -HANDLE / 2 }}
            tabIndex={0}
          >
            <span
              className={cn(
                "-translate-x-1/2 rounded-full bg-rose-600 px-2 font-semibold text-[13px] text-white tabular-nums leading-7 ring-3 ring-white transition-shadow duration-150 group-focus-visible/clock:ring-zinc-900 dark:ring-zinc-900 dark:group-focus-visible/clock:ring-white",
                held && "shadow-[0_8px_18px_-4px_rgb(225_29_72/0.6)]"
              )}
            >
              {clock(now)}
            </span>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
