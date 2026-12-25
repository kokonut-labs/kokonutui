"use client";

import { Users } from "lucide-react";
import { animate, motion, motionValue } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const HOUR = 88;
const ROW = 68;
const SIDE = 114;
/** Everything lands on a quarter of an hour. */
const STEP = 15;

export interface Room {
  id: string;
  name: string;
  seats: number;
  /** Tailwind classes for its bookings. */
  tint: string;
}

export interface Booking {
  id: string;
  room: string;
  title: string;
  who: string;
  /** Minutes from midnight. */
  start: number;
  end: number;
}

export interface EventCalendarProps
  extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  title?: string;
  rooms?: Room[];
  defaultBookings?: Booking[];
  /** Opening hours, 0 to 24. */
  open?: number;
  close?: number;
  /** Minutes from midnight, for the line that marks now. */
  now?: number;
  onBookingsChange?: (bookings: Booking[]) => void;
}

const ROOMS: Room[] = [
  {
    id: "atrium",
    name: "Atrium",
    seats: 14,
    tint: "bg-sky-200 text-sky-950 dark:bg-sky-800 dark:text-sky-50",
  },
  {
    id: "library",
    name: "Library",
    seats: 6,
    tint: "bg-lime-200 text-lime-950 dark:bg-lime-800 dark:text-lime-50",
  },
  {
    id: "studio",
    name: "Studio",
    seats: 8,
    tint: "bg-orange-200 text-orange-950 dark:bg-orange-800 dark:text-orange-50",
  },
  {
    id: "booth",
    name: "Booth",
    seats: 2,
    tint: "bg-fuchsia-200 text-fuchsia-950 dark:bg-fuchsia-800 dark:text-fuchsia-50",
  },
  {
    id: "garden",
    name: "Garden",
    seats: 20,
    tint: "bg-emerald-200 text-emerald-950 dark:bg-emerald-800 dark:text-emerald-50",
  },
];

const BOOKINGS: Booking[] = [
  {
    id: "b1",
    room: "atrium",
    title: "All hands",
    who: "Maya Chen",
    start: 570,
    end: 630,
  },
  {
    id: "b2",
    room: "atrium",
    title: "Client workshop",
    who: "Theo Laurent",
    start: 780,
    end: 930,
  },
  {
    id: "b3",
    room: "library",
    title: "Critique",
    who: "Ines Okafor",
    start: 600,
    end: 675,
  },
  {
    id: "b4",
    room: "library",
    title: "Interview",
    who: "Jonas Reiter",
    start: 840,
    end: 900,
  },
  {
    id: "b5",
    room: "studio",
    title: "Photo shoot",
    who: "Sara Lindqvist",
    start: 540,
    end: 720,
  },
  {
    id: "b6",
    room: "studio",
    title: "Podcast",
    who: "Theo Laurent",
    start: 765,
    end: 840,
  },
  {
    id: "b7",
    room: "booth",
    title: "1:1",
    who: "Maya Chen",
    start: 660,
    end: 690,
  },
  {
    id: "b8",
    room: "booth",
    title: "Sales call",
    who: "Jonas Reiter",
    start: 870,
    end: 930,
  },
  {
    id: "b9",
    room: "garden",
    title: "Team lunch",
    who: "Ines Okafor",
    start: 720,
    end: 795,
  },
];

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const snap = (m: number) => Math.round(m / STEP) * STEP;
const clock = (m: number) =>
  `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
const px = (m: number) => (m / 60) * HOUR;

interface Hold {
  id: string;
  mode: "move" | "end" | "new";
  /** Where it would land. */
  to: Booking;
  clash: boolean;
}

export default function EventCalendar({
  title = "Wednesday, January 13",
  rooms = ROOMS,
  defaultBookings = BOOKINGS,
  open = 9,
  close = 17,
  now = 11 * 60 + 20,
  onBookingsChange,
  className,
  ...props
}: EventCalendarProps) {
  const [bookings, setBookings] = useState(defaultBookings);
  const [hold, setHold] = useState<Hold | null>(null);
  const [naming, setNaming] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const [pos] = useState(() => ({
    x: motionValue(0),
    y: motionValue(0),
    w: motionValue(0),
  }));
  const [settling, setSettling] = useState<string | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const from = useRef<{ x: number; y: number; at: Booking } | null>(null);
  const count = useRef(0);
  const base = useId();

  const day = [open * 60, close * 60] as const;
  const rowOf = useMemo(() => new Map(rooms.map((r, i) => [r.id, i])), [rooms]);

  const clashes = (b: Booking) =>
    bookings.some(
      (o) =>
        o.id !== b.id && o.room === b.room && o.start < b.end && b.start < o.end
    );

  const save = (next: Booking[]) => {
    setBookings(next);
    onBookingsChange?.(next);
  };

  const grab =
    (b: Booking, mode: "move" | "end") => (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || naming) {
        return;
      }
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      from.current = { x: e.clientX, y: e.clientY, at: b };
      pos.x.jump(px(b.start - day[0]));
      pos.y.jump((rowOf.get(b.room) ?? 0) * ROW);
      pos.w.jump(px(b.end - b.start));
      setSettling(null);
      setHold({ id: b.id, mode, to: b, clash: false });
    };

  const land = (to: Booking) => {
    const clash = clashes(to);
    setHold((h) =>
      h &&
      (h.to.start !== to.start || h.to.end !== to.end || h.to.room !== to.room)
        ? { ...h, to, clash }
        : h
    );
  };

  const drag = (e: PointerEvent) => {
    const f = from.current;
    if (!(f && hold)) {
      return;
    }
    const dx = e.clientX - f.x;
    const dy = e.clientY - f.y;
    const minutes = (dx / HOUR) * 60;
    if (hold.mode === "move") {
      const length = f.at.end - f.at.start;
      pos.x.set(px(f.at.start - day[0]) + dx);
      pos.y.set((rowOf.get(f.at.room) ?? 0) * ROW + dy);
      const start = clamp(snap(f.at.start + minutes), day[0], day[1] - length);
      const row = clamp(
        Math.round((rowOf.get(f.at.room) ?? 0) + dy / ROW),
        0,
        rooms.length - 1
      );
      land({ ...f.at, start, end: start + length, room: rooms[row].id });
    } else if (hold.mode === "end") {
      pos.w.set(Math.max(px(STEP), px(f.at.end - f.at.start) + dx));
      land({
        ...f.at,
        end: clamp(snap(f.at.end + minutes), f.at.start + STEP, day[1]),
      });
    } else {
      const a = f.at.start;
      const b = clamp(snap(a + minutes), day[0], day[1]);
      land({
        ...f.at,
        start: Math.min(a, b),
        end: Math.max(a, b, Math.min(a, b) + STEP),
      });
    }
  };

  const drop = () => {
    const f = from.current;
    from.current = null;
    if (!(f && hold)) {
      return;
    }
    const { to, clash, mode, id } = hold;
    setHold(null);
    if (mode === "new") {
      if (!clash && to.end - to.start >= STEP * 2) {
        save([...bookings, to]);
        setNaming(id);
      }
      return;
    }
    const end = clash ? f.at : to;
    if (clash) {
      const other = bookings.find(
        (o) =>
          o.id !== id &&
          o.room === to.room &&
          o.start < to.end &&
          to.start < o.end
      );
      setSaid(
        `${other?.title ?? "Another booking"} is already there. Put back.`
      );
    } else {
      save(bookings.map((b) => (b.id === id ? to : b)));
      setSaid(
        `${to.title}: ${rooms[rowOf.get(to.room) ?? 0].name}, ${clock(to.start)} to ${clock(to.end)}.`
      );
    }
    setSettling(id);
    const spring = {
      type: "spring",
      visualDuration: 0.28,
      bounce: clash ? 0 : 0.18,
    } as const;
    animate(pos.y, (rowOf.get(end.room) ?? 0) * ROW, spring);
    animate(pos.w, px(end.end - end.start), spring);
    animate(pos.x, px(end.start - day[0]), spring).then(() =>
      setSettling((s) => (s === id ? null : s))
    );
  };

  const draw = (e: PointerEvent<HTMLDivElement>) => {
    // On touch the grid scrolls; new bookings are drawn with a mouse.
    if (
      e.button !== 0 ||
      e.pointerType !== "mouse" ||
      naming ||
      !field.current
    ) {
      return;
    }
    const b = field.current.getBoundingClientRect();
    const room =
      rooms[clamp(Math.floor((e.clientY - b.top) / ROW), 0, rooms.length - 1)];
    const start = clamp(
      Math.floor((((e.clientX - b.left) / HOUR) * 60) / STEP) * STEP + day[0],
      day[0],
      day[1] - STEP
    );
    const id = `${base}-${count.current++}`;
    const at = {
      id,
      room: room.id,
      title: "",
      who: "You",
      start,
      end: start + STEP,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    from.current = { x: e.clientX, y: e.clientY, at };
    setHold({ id, mode: "new", to: at, clash: clashes(at) });
  };

  const onKey = (b: Booking) => (e: KeyboardEvent) => {
    const side = { ArrowLeft: -STEP, ArrowRight: STEP }[e.key];
    const rows = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (e.key === "Delete" || e.key === "Backspace") {
      save(bookings.filter((o) => o.id !== b.id));
      setSaid(`${b.title} removed.`);
      return;
    }
    if (!(side || rows)) {
      return;
    }
    e.preventDefault();
    let to = b;
    if (side && e.shiftKey) {
      to = { ...b, end: clamp(b.end + side, b.start + STEP, day[1]) };
    } else if (side) {
      const start = clamp(b.start + side, day[0], day[1] - (b.end - b.start));
      to = { ...b, start, end: start + b.end - b.start };
    } else if (rows) {
      to = {
        ...b,
        room: rooms[clamp((rowOf.get(b.room) ?? 0) + rows, 0, rooms.length - 1)]
          .id,
      };
    }
    if (clashes(to)) {
      setSaid("Taken at that time.");
    } else {
      save(bookings.map((o) => (o.id === b.id ? to : o)));
      setSaid(
        `${rooms[rowOf.get(to.room) ?? 0].name}, ${clock(to.start)} to ${clock(to.end)}.`
      );
    }
  };

  const width = px(day[1] - day[0]);
  const hours = Array.from({ length: close - open + 1 }, (_, i) => open + i);

  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-3xl bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-16px_rgb(0_0_0/0.12)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
        className
      )}
      {...props}
    >
      <div className="flex h-15 items-center justify-between gap-4 px-5">
        <h3 className="truncate font-semibold text-lg tracking-tight">
          {title}
        </h3>
        <p className="shrink-0 text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
          {bookings.length} bookings
        </p>
      </div>
      <div className="overflow-x-auto overscroll-x-contain [scrollbar-width:thin]">
        <div className="relative" style={{ width: SIDE + width + 28 }}>
          <div
            aria-hidden
            className="flex h-8 border-zinc-200 border-b dark:border-zinc-800"
          >
            <span
              className="sticky left-0 z-20 shrink-0 bg-white dark:bg-zinc-900"
              style={{ width: SIDE }}
            />
            <span className="relative">
              {hours.map((h, i) => (
                <span
                  className="absolute top-1.5 -translate-x-1/2 text-xs text-zinc-500 tabular-nums first:translate-x-0 dark:text-zinc-400"
                  key={h}
                  style={{ left: i * HOUR }}
                >
                  {h}:00
                </span>
              ))}
            </span>
          </div>
          <div className="flex">
            <ul
              className="sticky left-0 z-20 shrink-0 bg-white dark:bg-zinc-900"
              style={{ width: SIDE }}
            >
              {rooms.map((r) => (
                <li
                  className={cn(
                    "flex flex-col justify-center border-zinc-100 border-b pl-5 transition-colors duration-150 last:border-b-0 dark:border-zinc-800",
                    hold &&
                      hold.to.room !== r.id &&
                      "text-zinc-400 dark:text-zinc-500"
                  )}
                  key={r.id}
                  style={{ height: ROW }}
                >
                  <span className="font-medium text-sm">{r.name}</span>
                  <span className="mt-0.5 flex items-center gap-1 text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400">
                    <Users aria-hidden className="size-3.5" />
                    <span className="sr-only">Seats</span>
                    {r.seats}
                  </span>
                </li>
              ))}
            </ul>
            <div
              className="relative cursor-crosshair select-none"
              onPointerCancel={drop}
              onPointerDown={draw}
              onPointerMove={drag}
              onPointerUp={drop}
              ref={field}
              style={{
                width,
                height: rooms.length * ROW,
                backgroundImage: `repeating-linear-gradient(90deg, rgb(128 128 140 / 0.16) 0 1px, transparent 1px ${HOUR}px)`,
              }}
            >
              {rooms.slice(1).map((r, i) => (
                <div
                  aria-hidden
                  className="absolute inset-x-0 h-px bg-zinc-100 dark:bg-zinc-800"
                  key={r.id}
                  style={{ top: (i + 1) * ROW - 1 }}
                />
              ))}
              {now > day[0] && now < day[1] ? (
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 w-px bg-rose-600"
                  style={{ left: px(now - day[0]) }}
                >
                  <span className="absolute -top-1 -left-[3px] size-[7px] rounded-full bg-rose-600" />
                </div>
              ) : null}
              {hold ? (
                <div
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute rounded-xl border-2 border-dashed transition-[left,top,width] duration-120 ease-out motion-reduce:transition-none",
                    hold.clash
                      ? "border-red-500 bg-red-500/10"
                      : "border-zinc-400 bg-zinc-500/5 dark:border-zinc-500"
                  )}
                  style={{
                    left: px(hold.to.start - day[0]) + 2,
                    top: (rowOf.get(hold.to.room) ?? 0) * ROW + 5,
                    width: px(hold.to.end - hold.to.start) - 4,
                    height: ROW - 11,
                  }}
                >
                  {hold.mode === "new" ? (
                    <span className="block px-2 pt-1 font-medium text-xs tabular-nums">
                      {hold.clash
                        ? "Taken"
                        : `${clock(hold.to.start)} – ${clock(hold.to.end)}`}
                    </span>
                  ) : null}
                </div>
              ) : null}
              {bookings.map((b) => {
                const held = hold?.id === b.id ? hold : null;
                const live = held !== null || settling === b.id;
                const at = held?.to ?? b;
                const small = at.end - at.start < 45;
                const tint = rooms[rowOf.get(at.room) ?? 0].tint;
                return (
                  <motion.div
                    className={cn(
                      "absolute top-0 left-0 p-0.5",
                      live ? "z-30" : "z-0"
                    )}
                    key={b.id}
                    style={
                      live
                        ? { x: pos.x, y: pos.y, width: pos.w, height: ROW }
                        : {
                            x: px(b.start - day[0]),
                            y: (rowOf.get(b.room) ?? 0) * ROW,
                            width: px(b.end - b.start),
                            height: ROW,
                          }
                    }
                  >
                    {/* biome-ignore lint/a11y/useSemanticElements: it holds an input while it is being named */}
                    <div
                      aria-label={`${b.title}, ${rooms[rowOf.get(b.room) ?? 0].name}, ${clock(b.start)} to ${clock(b.end)}. Arrows move it, Shift and arrows change its length.`}
                      className={cn(
                        "group/b relative my-[3px] flex h-[56px] cursor-grab touch-manipulation flex-col justify-center overflow-hidden rounded-xl px-2.5 outline-none transition-[background-color,box-shadow,opacity] duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-1 dark:focus-visible:ring-white dark:focus-visible:ring-offset-zinc-900",
                        held?.clash ? "bg-red-600 text-white" : tint,
                        held &&
                          "cursor-grabbing shadow-[0_12px_24px_-8px_rgb(0_0_0/0.35)]"
                      )}
                      onKeyDown={naming === b.id ? undefined : onKey(b)}
                      onPointerDown={grab(b, "move")}
                      role="button"
                      style={{ touchAction: held ? "none" : undefined }}
                      tabIndex={0}
                    >
                      {naming === b.id ? (
                        <input
                          aria-label="Booking name"
                          // biome-ignore lint/a11y/noAutofocus: the booking they just drew
                          autoFocus
                          className="w-full bg-transparent font-medium text-sm outline-none placeholder:text-current/60"
                          onBlur={(e) => {
                            const name = e.target.value.trim();
                            save(
                              name
                                ? bookings.map((o) =>
                                    o.id === b.id ? { ...o, title: name } : o
                                  )
                                : bookings.filter((o) => o.id !== b.id)
                            );
                            setNaming(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Escape") {
                              e.currentTarget.value = "";
                            }
                            if (e.key === "Enter" || e.key === "Escape") {
                              e.currentTarget.blur();
                            }
                          }}
                          onPointerDown={(e) => e.stopPropagation()}
                          placeholder="Name it"
                        />
                      ) : (
                        <span className="truncate font-medium text-sm">
                          {b.title}
                        </span>
                      )}
                      {small && !held ? null : (
                        <span className="truncate text-xs tabular-nums opacity-75">
                          {held?.clash
                            ? "Taken"
                            : at.end - at.start > 60
                              ? `${clock(at.start)} – ${clock(at.end)}`
                              : held?.mode === "end"
                                ? `to ${clock(at.end)}`
                                : clock(at.start)}
                        </span>
                      )}
                      <span
                        aria-hidden
                        className="absolute inset-y-0 right-0 w-3 cursor-ew-resize touch-none after:absolute after:inset-y-3.5 after:right-1 after:w-[3px] after:rounded-full after:bg-current after:opacity-0 after:transition-opacity after:duration-150 group-hover/b:after:opacity-40 group-focus-visible/b:after:opacity-40"
                        onPointerDown={grab(b, "end")}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
    </div>
  );
}
