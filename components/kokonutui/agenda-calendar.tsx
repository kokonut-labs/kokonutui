"use client";

/**
 * @author: @dorianbaffier
 * @description: Agenda Calendar
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const DAY = 86_400_000;

/** A Notionists portrait by Zoish (CC0), drawn by DiceBear from the name. */
const face = (name: string, image?: string) =>
  image
    ? `url(${image})`
    : `url(https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=96&backgroundColor=e5e5e5)`;

export interface AgendaPerson {
  name: string;
  /** URL of a photo. Without one a portrait is drawn from the name. */
  image?: string;
}

export interface AgendaEvent {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  /** Minutes from midnight. */
  start: number;
  end: number;
  place?: string;
  people?: AgendaPerson[];
  /** Tailwind background class for its bar. */
  color?: string;
}

export interface AgendaCalendarProps
  extends Omit<ComponentProps<"div">, "children"> {
  events?: AgendaEvent[];
  /** YYYY-MM-DD. The default goes with the demo events, so pass the real one. */
  today?: string;
  locale?: string;
  onSelectEvent?: (event: AgendaEvent) => void;
}

const at = (h: number, m = 0) => h * 60 + m;
const DEMO: AgendaEvent[] = [
  {
    id: "a1",
    date: "2027-01-05",
    title: "Kickoff",
    start: at(10),
    end: at(11, 30),
    place: "Room Nord",
    people: [{ name: "Maya Chen" }, { name: "Theo Laurent" }],
    color: "bg-orange-500",
  },
  {
    id: "a2",
    date: "2027-01-07",
    title: "Budget sign-off",
    start: at(11, 30),
    end: at(12),
    place: "Video call",
    people: [{ name: "Ines Okafor" }],
    color: "bg-sky-500",
  },
  {
    id: "a3",
    date: "2027-01-08",
    title: "Pottery class",
    start: at(18),
    end: at(20, 30),
    place: "Atelier Nue",
    color: "bg-emerald-500",
  },
  {
    id: "a4",
    date: "2027-01-12",
    title: "Train to Lyon",
    start: at(7, 58),
    end: at(10),
    place: "Gare de Lyon",
    color: "bg-violet-500",
  },
  {
    id: "a5",
    date: "2027-01-12",
    title: "Site visit",
    start: at(11),
    end: at(16),
    place: "Confluence",
    people: [
      { name: "Jonas Reiter" },
      { name: "Sara Lindqvist" },
      { name: "Maya Chen" },
    ],
    color: "bg-orange-500",
  },
  {
    id: "a6",
    date: "2027-01-12",
    title: "Dinner at Daniel et Denise",
    start: at(20),
    end: at(22),
    place: "Vieux Lyon",
    people: [{ name: "Sara Lindqvist" }],
    color: "bg-rose-500",
  },
  {
    id: "a7",
    date: "2027-01-13",
    title: "Roadmap review",
    start: at(9, 30),
    end: at(10, 45),
    place: "Terrace",
    people: [
      { name: "Theo Laurent" },
      { name: "Ines Okafor" },
      { name: "Jonas Reiter" },
    ],
    color: "bg-orange-500",
  },
  {
    id: "a8",
    date: "2027-01-13",
    title: "Dentist",
    start: at(14, 15),
    end: at(15),
    place: "Rue Monge",
    color: "bg-rose-500",
  },
  {
    id: "a9",
    date: "2027-01-15",
    title: "Design critique",
    start: at(14),
    end: at(15),
    place: "Room Sud",
    people: [{ name: "Ines Okafor" }, { name: "Maya Chen" }],
    color: "bg-orange-500",
  },
  {
    id: "a10",
    date: "2027-01-15",
    title: "Climbing with Theo",
    start: at(18, 30),
    end: at(20),
    place: "Arkose Nation",
    people: [{ name: "Theo Laurent" }],
    color: "bg-emerald-500",
  },
  {
    id: "a11",
    date: "2027-01-19",
    title: "Beta launch",
    start: at(9),
    end: at(18),
    place: "Everywhere",
    people: [
      { name: "Maya Chen" },
      { name: "Theo Laurent" },
      { name: "Ines Okafor" },
    ],
    color: "bg-violet-500",
  },
  {
    id: "a12",
    date: "2027-01-20",
    title: "Press call",
    start: at(11),
    end: at(11, 45),
    place: "Video call",
    color: "bg-sky-500",
  },
  {
    id: "a13",
    date: "2027-01-22",
    title: "Retro",
    start: at(16),
    end: at(17),
    place: "Room Nord",
    people: [{ name: "Jonas Reiter" }, { name: "Ines Okafor" }],
    color: "bg-orange-500",
  },
  {
    id: "a14",
    date: "2027-01-24",
    title: "Mum’s birthday lunch",
    start: at(12, 30),
    end: at(16),
    place: "Versailles",
    color: "bg-rose-500",
  },
  {
    id: "a15",
    date: "2027-01-26",
    title: "Hiring panel",
    start: at(13, 30),
    end: at(16),
    place: "Room Sud",
    people: [{ name: "Sara Lindqvist" }, { name: "Jonas Reiter" }],
    color: "bg-orange-500",
  },
  {
    id: "a16",
    date: "2027-01-29",
    title: "Night train to the Alps",
    start: at(21, 20),
    end: at(23, 59),
    place: "Austerlitz",
    color: "bg-violet-500",
  },
];

const toMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
const toKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const clock = (m: number) =>
  `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
const length = (m: number) => {
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return [h ? `${h} h` : "", rest ? `${rest} min` : ""]
    .filter(Boolean)
    .join(" ");
};

/** How full a day is, in four steps, from the hours booked. */
const HEAT = [
  "",
  "bg-orange-100 dark:bg-orange-500/15",
  "bg-orange-200 dark:bg-orange-500/35",
  "bg-orange-300 dark:bg-orange-500/60",
];
const heatOf = (minutes: number) =>
  [0, 90, 240].filter((limit) => minutes > limit).length;

export default function AgendaCalendar({
  events = DEMO,
  today = "2027-01-13",
  locale = "en-US",
  onSelectEvent,
  className,
  ...props
}: AgendaCalendarProps) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const [day, setDay] = useState(today);
  const list = useRef<HTMLDivElement>(null);
  const seeking = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ring = useId();

  const f = useMemo(
    () => ({
      month: new Intl.DateTimeFormat(locale, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }),
      full: new Intl.DateTimeFormat(locale, {
        weekday: "long",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      }),
      week: new Intl.DateTimeFormat(locale, {
        weekday: "long",
        timeZone: "UTC",
      }),
      short: new Intl.DateTimeFormat(locale, {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }),
    }),
    [locale]
  );

  const days = useMemo(() => {
    const map = new Map<string, AgendaEvent[]>();
    for (const e of [...events].sort(
      (a, b) => a.date.localeCompare(b.date) || a.start - b.start
    )) {
      map.set(e.date, [...(map.get(e.date) ?? []), e]);
    }
    // Today is always there, even with nothing on.
    if (!map.has(today)) {
      map.set(today, []);
    }
    return [...map].sort(([a], [b]) => a.localeCompare(b));
  }, [events, today]);

  const first = toMs(`${month}-01`);
  const start = first - ((new Date(first).getUTCDay() + 6) % 7) * DAY;
  const cells = Array.from({ length: 42 }, (_, i) => toKey(start + i * DAY));

  const seek = useCallback((to: string, smooth = true) => {
    const box = list.current;
    const heads = [
      ...(box?.querySelectorAll<HTMLElement>("[data-date]") ?? []),
    ];
    // A free day goes to the next one with something on.
    const el = heads.find((h) => (h.dataset.date ?? "") >= to) ?? heads.at(-1);
    if (!(box && el)) {
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (seeking.current) {
      clearTimeout(seeking.current);
    }
    seeking.current = setTimeout(() => {
      seeking.current = null;
    }, 700);
    box.scrollTo({
      top: el.offsetTop,
      behavior: smooth && !still ? "smooth" : "auto",
    });
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: opens on today once
  useLayoutEffect(() => {
    seek(today, false);
  }, []);

  const pick = (to: string) => {
    setDay(to);
    setMonth(to.slice(0, 7));
    seek(to);
  };

  const onScroll = () => {
    const box = list.current;
    // While a click is being answered, the list is not the one leading.
    if (!box || seeking.current) {
      return;
    }
    let now = "";
    for (const h of box.querySelectorAll<HTMLElement>("[data-date]")) {
      if (h.offsetTop <= box.scrollTop + 24) {
        now = h.dataset.date ?? "";
      }
    }
    if (now && now !== day) {
      setDay(now);
      setMonth(now.slice(0, 7));
    }
  };

  const flip = (by: number) => {
    const d = new Date(first);
    setMonth(
      toKey(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + by, 1)).slice(0, 7)
    );
  };

  const nav =
    "flex size-8 cursor-pointer items-center justify-center rounded-full text-zinc-600 outline-none transition-colors duration-150 hover:bg-zinc-200/70 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:text-zinc-400 dark:focus-visible:ring-white/50 dark:hover:bg-zinc-700 dark:hover:text-white";

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          "@container w-full text-zinc-900 dark:text-zinc-100",
          className
        )}
        {...props}
      >
        <div className="mx-auto grid max-w-3xl @2xl:grid-cols-[316px_minmax(0,1fr)] overflow-hidden rounded-3xl bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-16px_rgb(0_0_0/0.12)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]">
          <div className="bg-zinc-50 @2xl:p-5 p-4 dark:bg-zinc-800/50">
            <div className="mb-3 flex items-center pl-2">
              <h3
                aria-live="polite"
                className="mr-auto font-semibold tracking-tight"
              >
                {f.month.format(first)}
              </h3>
              <button
                aria-label="Previous month"
                className={nav}
                onClick={() => flip(-1)}
                type="button"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                aria-label="Next month"
                className={nav}
                onClick={() => flip(1)}
                type="button"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
            <div
              aria-hidden
              className="grid grid-cols-7 pb-1 text-center text-xs text-zinc-500 dark:text-zinc-400"
            >
              {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: two days share a letter
                <span key={i}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((d) => {
                const booked = days.find(([k]) => k === d)?.[1] ?? [];
                const heat = heatOf(
                  booked.reduce((s, e) => s + e.end - e.start, 0)
                );
                const on = d === day;
                const inside = d.startsWith(month);
                return (
                  <button
                    aria-current={d === today ? "date" : undefined}
                    aria-label={`${f.full.format(toMs(d))}${booked.length ? `, ${booked.length} ${booked.length === 1 ? "event" : "events"}` : ""}`}
                    aria-pressed={on}
                    className={cn(
                      "relative flex @max-2xl:aspect-[1/0.8] aspect-square cursor-pointer items-center justify-center rounded-[11px] text-sm tabular-nums outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900/50 dark:focus-visible:ring-white/60",
                      inside ? HEAT[heat] : "text-zinc-400 dark:text-zinc-500",
                      heat === 0 &&
                        "hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60",
                      d === today && "font-semibold"
                    )}
                    key={d}
                    onClick={() => pick(d)}
                    type="button"
                  >
                    {on ? (
                      <motion.span
                        className="absolute inset-0 rounded-[11px] ring-2 ring-zinc-900 dark:ring-white"
                        layoutId={ring}
                        transition={{
                          type: "spring",
                          visualDuration: 0.25,
                          bounce: 0.15,
                        }}
                      />
                    ) : null}
                    {Number(d.slice(8))}
                    {d === today ? (
                      <span className="absolute bottom-1 size-1 rounded-full bg-zinc-900 dark:bg-white" />
                    ) : null}
                  </button>
                );
              })}
            </div>
            <div
              aria-hidden
              className="mt-4 @2xl:flex hidden items-center gap-1.5 pl-2 text-xs text-zinc-500 dark:text-zinc-400"
            >
              Free
              {HEAT.map((h) => (
                <span
                  className={cn(
                    "size-3 rounded-[4px]",
                    h || "bg-zinc-200/70 dark:bg-zinc-700/60"
                  )}
                  key={h}
                />
              ))}
              Full
            </div>
          </div>

          <div
            className="relative h-[420px] overflow-y-auto overscroll-contain [scrollbar-width:thin]"
            onScroll={onScroll}
            ref={list}
          >
            {days.map(([d, items]) => (
              <section
                aria-label={f.full.format(toMs(d))}
                data-date={d}
                key={d}
              >
                <h4 className="sticky top-0 z-10 flex items-baseline gap-2 bg-white px-5 pt-4 pb-2 text-sm dark:bg-zinc-900">
                  <span className="font-semibold">
                    {d === today ? "Today" : f.week.format(toMs(d))}
                  </span>
                  <span className="text-zinc-500 tabular-nums dark:text-zinc-400">
                    {f.short.format(toMs(d))}
                  </span>
                </h4>
                <ul className="px-2.5 pb-3">
                  {items.map((e, i) => {
                    const free = i > 0 ? e.start - items[i - 1].end : 0;
                    return (
                      <li key={e.id}>
                        {free >= 30 ? (
                          <p className="flex items-center gap-3 py-1 pr-2.5 pl-[74px] text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400">
                            {length(free)} free
                          </p>
                        ) : null}
                        <button
                          className="group/e flex w-full cursor-pointer items-stretch gap-3 rounded-2xl px-2.5 py-2 text-left outline-none transition-colors duration-150 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-900/40 focus-visible:ring-inset dark:focus-visible:ring-white/50 dark:hover:bg-zinc-800"
                          onClick={() => onSelectEvent?.(e)}
                          type="button"
                        >
                          <span className="w-10 shrink-0 pt-px text-right text-[13px] tabular-nums">
                            <span className="block leading-5">
                              {clock(e.start)}
                            </span>
                            <span className="block text-zinc-500 leading-5 dark:text-zinc-400">
                              {clock(e.end)}
                            </span>
                          </span>
                          <span
                            className={cn(
                              "w-1 shrink-0 rounded-full",
                              e.color ?? "bg-orange-500"
                            )}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-sm leading-5">
                              {e.title}
                            </span>
                            {e.place ? (
                              <span className="flex items-center gap-1 text-[13px] text-zinc-500 leading-5 dark:text-zinc-400">
                                <MapPin
                                  aria-hidden
                                  className="size-3.5 shrink-0"
                                />
                                <span className="truncate">{e.place}</span>
                              </span>
                            ) : null}
                          </span>
                          {e.people?.length ? (
                            <span className="flex shrink-0 items-center self-center">
                              <span className="sr-only">
                                With {e.people.map((p) => p.name).join(", ")}
                              </span>
                              {e.people.map((p) => (
                                <span
                                  aria-hidden
                                  className="-ml-1.5 size-6 rounded-full bg-cover bg-zinc-200 ring-2 ring-white first:ml-0 dark:ring-zinc-900"
                                  key={p.name}
                                  style={{
                                    backgroundImage: face(p.name, p.image),
                                  }}
                                />
                              ))}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                  {items.length === 0 ? (
                    <li className="px-2.5 py-2 text-sm text-zinc-500 dark:text-zinc-400">
                      Nothing planned.
                    </li>
                  ) : null}
                </ul>
              </section>
            ))}
            {/* Room for the last day to reach the top. */}
            <div aria-hidden className="h-72" />
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
