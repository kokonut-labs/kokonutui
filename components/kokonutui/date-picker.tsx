"use client";

/**
 * @author: @dorianbaffier
 * @description: Date Picker
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Popover } from "@base-ui/react/popover";
import { ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface DateShortcut {
  label: string;
  /** Days from today, or a function that answers with an ISO date. */
  date: number | ((today: string) => string);
}

export interface DatePickerProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  label?: string;
  placeholder?: string;
  /** Dates are plain ISO days, such as `2027-01-04`: no time, no time zone. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (date: string) => void;
  /** First and last day that can be picked. */
  min?: string;
  max?: string;
  /** Answer true for a day that can't be picked, such as a holiday. */
  isDisabled?: (date: string) => boolean;
  shortcuts?: DateShortcut[];
  /** 0 is Sunday, 1 is Monday. */
  weekStartsOn?: 0 | 1;
  locale?: string;
  /** Name of the field in a form. Sends the ISO date. */
  name?: string;
  disabled?: boolean;
  defaultOpen?: boolean;
}

/** Days are counted from 1 January 1970, so adding one is always a day. */
const DAY_MS = 86_400_000;
const toDay = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;
const toIso = (day: number) =>
  new Date(day * DAY_MS).toISOString().slice(0, 10);
const weekday = (day: number) => new Date(day * DAY_MS).getUTCDay();
const monthOf = (day: number) => {
  const date = new Date(day * DAY_MS);
  return date.getUTCFullYear() * 12 + date.getUTCMonth();
};
const firstOf = (month: number) =>
  Date.UTC(Math.floor(month / 12), month % 12, 1) / DAY_MS;

const nextMonday = (today: string) => {
  const day = toDay(today);
  return toIso(day + ((8 - weekday(day)) % 7 || 7));
};

const SHORTCUTS: DateShortcut[] = [
  { label: "Today", date: 0 },
  { label: "Tomorrow", date: 1 },
  { label: "Monday", date: nextMonday },
  { label: "In 2 weeks", date: 14 },
];

const ROW = 42;
const DISC = 38;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const GLIDE = { type: "spring", duration: 0.42, bounce: 0.18 } as const;
const SLIDE = { type: "spring", duration: 0.45, bounce: 0 } as const;
/** Lets the disc land on the day before the calendar folds away. */
const CLOSE_MS = 240;

const PANE = {
  enter: (way: number) => ({ x: `${way * 100}%`, opacity: 0 }),
  rest: { x: "0%", opacity: 1 },
  leave: (way: number) => ({ x: `${way * -100}%`, opacity: 0 }),
};

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100";

/** The same day in another month, or its last day when that one is shorter. */
const shift = (day: number, months: number) => {
  const month = monthOf(day) + months;
  return Math.min(
    firstOf(month) + day - firstOf(monthOf(day)),
    firstOf(month + 1) - 1
  );
};

/** Where a key takes you from a day, or null for any other key. */
function landing(
  { key, shiftKey }: Pick<KeyboardEvent, "key" | "shiftKey">,
  day: number,
  weekStartsOn: number
) {
  const col = (weekday(day) - weekStartsOn + 7) % 7;
  switch (key) {
    case "ArrowLeft":
      return day - 1;
    case "ArrowRight":
      return day + 1;
    case "ArrowUp":
      return day - 7;
    case "ArrowDown":
      return day + 7;
    case "Home":
      return day - col;
    case "End":
      return day + 6 - col;
    case "PageUp":
      return shift(day, shiftKey ? -12 : -1);
    case "PageDown":
      return shift(day, shiftKey ? 12 : 1);
    default:
      return null;
  }
}

/** How far off a day is, in the words people use: "Tomorrow", "In 9 days". */
function away(days: number, locale: string) {
  const size = Math.abs(days);
  const words = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  let text = words.format(days, "day");
  if (size > 84) {
    text = words.format(Math.round(days / 30.4), "month");
  } else if (size >= 14 && size % 7 === 0) {
    text = words.format(days / 7, "week");
  }
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

/**
 * One day, picked from a calendar. The shortcuts show you where they land
 * before you take them: a ring hops to the day, turning the month if it has
 * to, and the red disc glides over once you choose.
 */
export default function DatePicker({
  label = "Due date",
  placeholder = "Pick a day",
  value: controlled,
  defaultValue = null,
  onValueChange,
  min,
  max,
  isDisabled,
  shortcuts = SHORTCUTS,
  weekStartsOn = 1,
  locale = "en-US",
  name,
  disabled,
  defaultOpen = false,
  className,
  ...props
}: DatePickerProps) {
  const [inner, setInner] = useState(defaultValue);
  const value = controlled === undefined ? inner : controlled;
  const selected = value ? toDay(value) : null;

  // Today is read after mount: the server may be a day ahead or behind.
  const [today, setToday] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(selected === null ? 0 : monthOf(selected));
  const [cursor, setCursor] = useState(selected ?? 0);
  const [ghost, setGhost] = useState<number | null>(null);
  const [way, setWay] = useState(1);
  const grid = useRef<HTMLDivElement>(null);
  const byKey = useRef(false);
  const byHand = useRef(false);
  const timer = useRef<number>(undefined);
  const id = useId();

  // biome-ignore lint/correctness/useExhaustiveDependencies: once, on mount
  useEffect(() => {
    const now = new Date();
    const day =
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS;
    setToday(day);
    setMonth(monthOf(selected ?? day));
    setCursor(selected ?? day);
    setOpen(defaultOpen);
    return () => window.clearTimeout(timer.current);
  }, []);

  // A date set from outside brings the calendar to its month.
  useEffect(() => {
    if (selected !== null) {
      setMonth(monthOf(selected));
      setCursor(selected);
    }
  }, [selected]);

  // After the arrow keys, focus follows the cursor into the new month.
  useEffect(() => {
    if (byKey.current) {
      byKey.current = false;
      grid.current
        ?.querySelector<HTMLElement>(`[data-day="${cursor}"]`)
        ?.focus();
    }
  }, [cursor]);

  const blocked = (day: number) =>
    (min !== undefined && day < toDay(min)) ||
    (max !== undefined && day > toDay(max)) ||
    (isDisabled?.(toIso(day)) ?? false);

  const show = (next: number) => {
    if (next !== month) {
      setWay(next > month ? 1 : -1);
      setMonth(next);
    }
  };

  const turn = (by: number) => {
    show(month + by);
    setGhost(null);
    // The tab stop comes along, on the first of the month.
    setCursor(firstOf(month + by));
  };

  const toggle = (next: boolean) => {
    window.clearTimeout(timer.current);
    if (next) {
      const day = selected ?? today ?? 0;
      byHand.current = true;
      setMonth(monthOf(day));
      setCursor(day);
    }
    setGhost(null);
    setOpen(next);
  };

  const pick = (day: number) => {
    if (blocked(day)) {
      return;
    }
    show(monthOf(day));
    setGhost(null);
    setCursor(day);
    setInner(toIso(day));
    onValueChange?.(toIso(day));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(false), CLOSE_MS);
  };

  const peek = (day: number | null) => {
    setGhost(day);
    show(monthOf(day ?? selected ?? cursor));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const to = landing(event, stop, weekStartsOn);
    if (to !== null) {
      event.preventDefault();
      byKey.current = true;
      setCursor(to);
      show(monthOf(to));
    }
  };

  const format = (day: number, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(
      day * DAY_MS
    );
  const full = (day: number) =>
    format(day, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  // The calendar always keeps one tab stop, also on a month it only peeks at.
  const stop = monthOf(cursor) === month ? cursor : firstOf(month);
  const lead = (weekday(firstOf(month)) - weekStartsOn + 7) % 7;
  // A Sunday, so the week can be named from any day.
  const week = Array.from(
    { length: 7 },
    (_, i) => 3 + ((i + weekStartsOn) % 7)
  );

  return (
    <MotionConfig reducedMotion="user">
      <div {...props} className={cn("w-full max-w-[340px]", className)}>
        <span
          className="mb-2 block font-medium text-[13px] text-zinc-600 dark:text-zinc-400"
          id={`${id}-label`}
        >
          {label}
        </span>
        {name ? <input name={name} type="hidden" value={value ?? ""} /> : null}
        <Popover.Root onOpenChange={toggle} open={open}>
          <Popover.Trigger
            aria-labelledby={`${id}-label ${id}-value`}
            className={cn(
              "flex h-[64px] w-full select-none items-center gap-3.5 rounded-[20px] bg-white pr-4 pl-3 text-left text-zinc-900 ring-1 ring-black/[0.12] transition-shadow duration-150 hover:ring-black/20 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-900 dark:text-zinc-50 dark:ring-white/[0.14] dark:hover:ring-white/25",
              FOCUS
            )}
            disabled={disabled}
          >
            <Leaf
              day={selected ?? today}
              empty={selected === null}
              format={format}
            />
            <span className="min-w-0 flex-1" id={`${id}-value`}>
              {selected === null ? (
                <span className="block text-[15px] text-zinc-500 dark:text-zinc-400">
                  {placeholder}
                </span>
              ) : (
                <>
                  <span className="block truncate font-medium text-[15px] leading-5">
                    {format(selected, {
                      weekday: "short",
                      day: "numeric",
                      month: "long",
                    })}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-zinc-500 leading-[18px] dark:text-zinc-400">
                    {today === null ? "\u00a0" : away(selected - today, locale)}
                  </span>
                </>
              )}
            </span>
            <ChevronsUpDown
              aria-hidden="true"
              className="size-4 shrink-0 text-zinc-400"
            />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner
              align="start"
              className="z-50 outline-none"
              collisionPadding={12}
              side="bottom"
              sideOffset={8}
            >
              <Popover.Popup
                aria-label={label}
                className="w-(--anchor-width) min-w-[min(308px,calc(100vw-24px))] origin-(--transform-origin) rounded-[24px] bg-white p-3 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_40px_-8px_rgb(0_0_0/0.18),0_2px_6px_rgb(0_0_0/0.05)] outline-none transition-[opacity,scale,translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-starting-style:-translate-y-1 data-ending-style:scale-[0.98] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-150 motion-reduce:transition-opacity dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12),0_16px_40px_-8px_rgb(0_0_0/0.7)]"
                // Opened by the page and not by a person: leave focus alone.
                initialFocus={() =>
                  byHand.current
                    ? (grid.current?.querySelector<HTMLElement>(
                        '[tabindex="0"]'
                      ) ?? true)
                    : false
                }
              >
                {today === null || shortcuts.length === 0 ? null : (
                  <div className="mb-3 flex gap-1 min-[360px]:gap-1.5">
                    {shortcuts.map((shortcut) => {
                      const day =
                        typeof shortcut.date === "number"
                          ? today + shortcut.date
                          : toDay(shortcut.date(toIso(today)));
                      return (
                        <button
                          className={cn(
                            "relative h-9 flex-auto select-none whitespace-nowrap rounded-xl bg-zinc-100 px-1 font-medium text-[12px] transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-1 hover:bg-zinc-200/80 disabled:pointer-events-none disabled:opacity-40 min-[360px]:px-2 min-[360px]:text-[13px] dark:bg-white/[0.07] dark:hover:bg-white/[0.13]",
                            FOCUS
                          )}
                          disabled={blocked(day)}
                          key={shortcut.label}
                          onBlur={() => setGhost(null)}
                          onClick={() => pick(day)}
                          onFocus={(event) => {
                            if (event.currentTarget.matches(":focus-visible")) {
                              peek(day);
                            }
                          }}
                          onPointerEnter={(event) => {
                            if (event.pointerType === "mouse") {
                              peek(day);
                            }
                          }}
                          onPointerLeave={() => setGhost(null)}
                          type="button"
                        >
                          {shortcut.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex h-10 items-center pl-2.5">
                  <div
                    aria-live="polite"
                    className="relative h-6 flex-1 overflow-hidden"
                  >
                    <AnimatePresence custom={way} initial={false}>
                      <motion.span
                        animate={{ y: 0, opacity: 1 }}
                        className="absolute inset-0 font-semibold text-[15px] leading-6 tracking-[-0.01em]"
                        exit={{ y: way * -16, opacity: 0 }}
                        initial={{ y: way * 16, opacity: 0 }}
                        key={month}
                        transition={{ duration: 0.25, ease: EASE_OUT }}
                      >
                        {format(firstOf(month), {
                          month: "long",
                          year: "numeric",
                        })}
                      </motion.span>
                    </AnimatePresence>
                  </div>
                  {[-1, 1].map((by) => {
                    const Icon = by < 0 ? ChevronLeft : ChevronRight;
                    const past =
                      by < 0
                        ? min !== undefined && firstOf(month) <= toDay(min)
                        : max !== undefined && firstOf(month + 1) > toDay(max);
                    return (
                      <button
                        aria-label={by < 0 ? "Previous month" : "Next month"}
                        className={cn(
                          "flex size-10 items-center justify-center rounded-full text-zinc-600 transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 disabled:pointer-events-none disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50",
                          FOCUS
                        )}
                        disabled={past}
                        key={by}
                        onClick={() => turn(by)}
                        type="button"
                      >
                        <Icon aria-hidden="true" className="size-[18px]" />
                      </button>
                    );
                  })}
                </div>

                <div aria-hidden="true" className="grid grid-cols-7">
                  {week.map((day) => (
                    <span
                      className="flex h-8 items-center justify-center text-[12px] text-zinc-500 dark:text-zinc-400"
                      key={day}
                    >
                      {format(day, { weekday: "short" }).slice(0, 2)}
                    </span>
                  ))}
                </div>

                {/* Always six weeks tall, so the arrows never move. */}
                <div
                  className="relative overflow-hidden"
                  ref={grid}
                  style={{ height: ROW * 6 }}
                >
                  <AnimatePresence custom={way} initial={false}>
                    <motion.div
                      animate="rest"
                      className="absolute inset-0"
                      custom={way}
                      exit="leave"
                      initial="enter"
                      key={month}
                      transition={SLIDE}
                      variants={PANE}
                    >
                      <Marker day={ghost} lead={lead} month={month} ring />
                      <Marker day={selected} lead={lead} month={month} />
                      <div className="relative grid grid-cols-7">
                        {Array.from(
                          { length: 42 },
                          (_, i) => firstOf(month) - lead + i
                        ).map((day) => {
                          const on = day === selected;
                          const inside = monthOf(day) === month;
                          return (
                            <button
                              aria-current={day === today ? "date" : undefined}
                              aria-disabled={blocked(day)}
                              aria-label={full(day)}
                              aria-pressed={on}
                              className="group/day flex select-none items-center justify-center font-medium text-[14.5px] tabular-nums outline-none aria-disabled:cursor-not-allowed aria-disabled:font-normal"
                              data-day={inside ? day : undefined}
                              key={day}
                              onClick={() => pick(day)}
                              onKeyDown={onKeyDown}
                              style={{ height: ROW }}
                              tabIndex={inside && day === stop ? 0 : -1}
                              type="button"
                            >
                              <span
                                className={cn(
                                  "relative flex items-center justify-center rounded-full transition-colors duration-150 group-focus-visible/day:ring-2 group-focus-visible/day:ring-zinc-900 group-focus-visible/day:ring-offset-2 group-focus-visible/day:ring-offset-white dark:group-focus-visible/day:ring-zinc-100 dark:group-focus-visible/day:ring-offset-zinc-900",
                                  dayColor({
                                    on: on && inside,
                                    inside,
                                    today: day === today,
                                  })
                                )}
                                style={{ width: DISC, height: DISC }}
                              >
                                {format(day, { day: "numeric" })}
                                {day === today && inside ? (
                                  <span
                                    aria-hidden="true"
                                    className="absolute bottom-[5px] size-1 rounded-full bg-current"
                                  />
                                ) : null}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </MotionConfig>
  );
}

function dayColor(day: { on: boolean; inside: boolean; today: boolean }) {
  if (day.on) {
    return "text-white delay-75";
  }
  let ink = "text-zinc-800 dark:text-zinc-200";
  if (!day.inside) {
    ink = "text-zinc-400 dark:text-zinc-500";
  } else if (day.today) {
    ink = "text-red-600 dark:text-red-400";
  }
  return cn(
    ink,
    "group-hover/day:bg-zinc-100 group-aria-disabled/day:bg-transparent group-aria-disabled/day:text-zinc-300 dark:group-aria-disabled/day:bg-transparent dark:group-aria-disabled/day:text-zinc-700 dark:group-hover/day:bg-white/[0.08]"
  );
}

/** The disc on the day you have, or the ring on the one you might take. */
function Marker({
  day,
  month,
  lead,
  ring = false,
}: {
  day: number | null;
  month: number;
  lead: number;
  ring?: boolean;
}) {
  const inside = day !== null && monthOf(day) === month;
  const cell = inside ? day - firstOf(month) + lead : 0;
  return (
    <AnimatePresence initial={false}>
      {inside ? (
        <motion.span
          animate={{
            left: `${((cell % 7) / 7) * 100}%`,
            top: Math.floor(cell / 7) * ROW,
            opacity: 1,
            scale: 1,
          }}
          aria-hidden="true"
          className="absolute flex w-[14.2857%] items-center justify-center"
          exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.15 } }}
          initial={{
            left: `${((cell % 7) / 7) * 100}%`,
            top: Math.floor(cell / 7) * ROW,
            opacity: 0,
            scale: 0.7,
          }}
          style={{ height: ROW }}
          transition={GLIDE}
        >
          <span
            className={cn(
              "rounded-full",
              ring
                ? "ring-2 ring-red-600 ring-inset dark:ring-red-400"
                : "bg-red-600"
            )}
            style={{ width: DISC, height: DISC }}
          />
        </motion.span>
      ) : null}
    </AnimatePresence>
  );
}

/** A leaf from a desk calendar. A new date drops in and the old one falls. */
function Leaf({
  day,
  empty,
  format,
}: {
  day: number | null;
  empty: boolean;
  format: (day: number, options: Intl.DateTimeFormatOptions) => string;
}) {
  return (
    <span
      aria-hidden="true"
      className="flex size-11 shrink-0 flex-col overflow-hidden rounded-xl bg-zinc-100 text-center dark:bg-white/[0.08]"
    >
      <span
        className={cn(
          "h-[15px] font-semibold text-[10px] leading-[15px] transition-colors duration-200",
          empty
            ? "bg-zinc-300 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300"
            : "bg-red-600 text-white"
        )}
      >
        {day === null ? "" : format(day, { month: "short" })}
      </span>
      <span className="relative flex-1 overflow-hidden">
        <AnimatePresence initial={false}>
          <motion.span
            animate={{ y: "0%", opacity: 1 }}
            className={cn(
              "absolute inset-0 flex items-center justify-center font-semibold text-[17px] tabular-nums tracking-[-0.02em]",
              empty && "text-zinc-400 dark:text-zinc-500"
            )}
            exit={{ y: "90%", opacity: 0 }}
            initial={{ y: "-90%", opacity: 0 }}
            key={day ?? "none"}
            transition={{ duration: 0.32, ease: EASE_OUT }}
          >
            {day === null ? "" : format(day, { day: "numeric" })}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}
