"use client";

/**
 * @author: @dorianbaffier
 * @description: Stay Picker
 * @version: 1.1.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const DAY_MS = 86_400_000;
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
/** Height of one week row, in px. The pill is drawn in the same units. */
const ROW = 52;

export interface Night {
  price: number;
  /** Sold out: you can't sleep here this night, but you can check out. */
  blocked?: boolean;
}

/** A night on the calendar. Gone ones can't be booked, whatever they cost. */
interface CalendarNight extends Night {
  gone: boolean;
}

export interface StayPickerProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** First month shown, as YYYY-MM. Defaults to next month. */
  month?: string;
  /** A stay to open with, as YYYY-MM-DD dates. The demo opens with a weekend. */
  defaultStay?: { checkIn: string; checkOut: string };
  /** Price and availability for one night, by date (YYYY-MM-DD). */
  getNight?: (date: string) => Night;
  /** Fewest nights one booking can be. */
  minNights?: number;
  /** Currency code, such as "EUR". A symbol works too and goes in front. */
  currency?: string;
  /** BCP 47 locale for amounts, such as "fr-FR". */
  locale?: string;
  /** Return your booking code, or a promise of it, to show it once booked. */
  onReserve?: (stay: {
    checkIn: string;
    checkOut: string;
    total: number;
  }) => string | void | Promise<string> | Promise<void>;
  className?: string;
}

const CURRENCY_CODE = /^[a-z]{3}$/i;

/**
 * Formats money for a currency code ("EUR"), or a symbol ("€") put in front.
 * Whole amounts drop their cents.
 */
function moneyFormatter(currency: string, locale: string) {
  const isCode = CURRENCY_CODE.test(currency);
  const style = isCode ? { style: "currency" as const, currency } : {};
  const exact = new Intl.NumberFormat(
    locale,
    isCode ? style : { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  );
  const whole = new Intl.NumberFormat(locale, {
    ...style,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return (value: number) => {
    const isWhole = exact.format(value) === exact.format(Math.round(value));
    const text = (isWhole ? whole : exact).format(value);
    return isCode ? text : `${currency}${text}`;
  };
}

/** Days since 1970, so ranges can cross months. */
const dayOf = (y: number, m: number, d: number) => Date.UTC(y, m, d) / DAY_MS;

const isoOf = (day: number) =>
  new Date(day * DAY_MS).toISOString().slice(0, 10);

const shortDate = (day: number) => {
  const date = new Date(day * DAY_MS);
  return `${MONTHS[date.getUTCMonth()].slice(0, 3)} ${date.getUTCDate()}`;
};

/** Seeded so the server and the browser price the same night the same way. */
function demoNight(iso: string): Night {
  const [y, m, d] = iso.split("-").map(Number);
  const day = dayOf(y, m - 1, d);
  let seed = (day * 7919) % 2_147_483_647;
  seed = (seed * 16_807) % 2_147_483_647;
  const weekday = (new Date(day * DAY_MS).getUTCDay() + 6) % 7;
  const weekend = weekday === 4 || weekday === 5;
  const price = 150 + (weekend ? 45 : 0) + (seed % 7) * 8;
  return { price, blocked: seed % 11 === 0 };
}

const never = () => () => undefined;

/** Next month as YYYY-MM, so every night in it is still ahead. */
const nextMonth = () => {
  const now = new Date();
  const month = now.getMonth() + 1;
  return `${now.getFullYear() + Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}`;
};

/** The visitor's date, counted in days like every night here. */
const today = () => {
  const now = new Date();
  return dayOf(now.getFullYear(), now.getMonth(), now.getDate());
};

const dayFrom = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return dayOf(y, m - 1, d);
};

interface Stay {
  start: number | null;
  end: number | null;
}
const NO_STAY: Stay = { start: null, end: null };

/** The demo's first free Friday to Monday, so the stay wraps onto a new week. */
function demoStay(month: string): Stay {
  const [y, m] = month.split("-").map(Number);
  const first = dayOf(y, m - 1, 1);
  for (let day = first + 7; day < first + 25; day++) {
    const friday = new Date(day * DAY_MS).getUTCDay() === 5;
    const free = [0, 1, 2].every((n) => !demoNight(isoOf(day + n)).blocked);
    if (friday && free) {
      return { start: day, end: day + 3 };
    }
  }
  return NO_STAY;
}

/** Holds the month's place on the server, which can't know the visitor's date. */
const PLACEHOLDER = "2027-01";

/** The month on show, or `known: false` until the visitor's date is read. */
function useMonth(initial: string | undefined) {
  const upcoming = useSyncExternalStore(never, nextMonth, () => null);
  const [turned, setTurned] = useState<{ year: number; month: number } | null>(
    null
  );
  const opening = initial ?? upcoming;
  const [y, m] = (opening ?? PLACEHOLDER).split("-").map(Number);
  const view = turned ?? { year: y, month: m - 1 };
  const turn = (delta: number) =>
    setTurned((current) => {
      const { year, month } = current ?? view;
      const next = month + delta;
      return {
        year: year + Math.floor(next / 12),
        month: ((next % 12) + 12) % 12,
      };
    });
  return { view, turn, opening };
}

interface Segment {
  row: number;
  from: number;
  to: number;
  roundLeft: boolean;
  roundRight: boolean;
}

const ARROW_STEP: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

const addedNights = (count: number) =>
  count === 1 ? "a night" : `${count} nights`;

/**
 * Where a stay from `from` can end if you aim for `to`: it can't run
 * through a sold-out night, and it can't be shorter than the minimum.
 */
function settleStay(
  from: number,
  to: number,
  minNights: number,
  blocked: (day: number) => boolean | undefined
): { end: number | null; note: string | null } {
  let end = to;
  let note: string | null = null;
  for (let d = from; d < to; d++) {
    if (blocked(d)) {
      end = d;
      note = `Sold out from ${shortDate(d)}`;
      break;
    }
  }
  if (end - from >= minNights) {
    return { end, note };
  }
  for (let d = from; d < from + minNights; d++) {
    if (blocked(d)) {
      return {
        end: null,
        note: `${minNights}-night minimum, and ${shortDate(d)} is sold out`,
      };
    }
  }
  return {
    end: from + minNights,
    note:
      to - from < minNights
        ? `${minNights}-night minimum, so we added ${addedNights(from + minNights - to)}`
        : note,
  };
}

/**
 * One row of the pill as a clip over a full-width bar, so it grows and
 * shrinks on the GPU. Ends are round only where the stay starts or stops.
 */
function clipFor(s: Segment) {
  const left = (s.from / 7) * 100;
  const right = 100 - ((s.to + 1) / 7) * 100;
  const l = s.roundLeft ? "22px" : "0px";
  const r = s.roundRight ? "22px" : "0px";
  return `inset(0% ${right}% 0% ${left}% round ${l} ${r} ${r} ${l})`;
}

/** The stay, cut into one segment per week row it crosses. */
function segmentsFor(
  start: number | null,
  end: number | null,
  first: number,
  daysIn: number,
  lead: number
) {
  const segments: Segment[] = [];
  if (start === null || end === null) {
    return segments;
  }
  const a = Math.max(start, first);
  const b = Math.min(end, first + daysIn - 1);
  const ia = a - first + lead;
  const ib = b - first + lead;
  for (
    let row = Math.floor(ia / 7);
    a <= b && row <= Math.floor(ib / 7);
    row++
  ) {
    const from = Math.max(ia, row * 7);
    const to = Math.min(ib, row * 7 + 6);
    segments.push({
      row,
      from: from % 7,
      to: to % 7,
      roundLeft: from === ia && a === start,
      roundRight: to === ib && b === end,
    });
  }
  return segments;
}

function summaryFor(
  start: number | null,
  end: number | null,
  reserved: boolean
) {
  if (start === null) {
    return "Pick a check-in night";
  }
  if (end === null) {
    return `Check-in ${shortDate(start)}. Now pick check-out`;
  }
  if (reserved) {
    return `Booked · ${shortDate(start)} – ${shortDate(end)}`;
  }
  return `${shortDate(start)} – ${shortDate(end)} · ${end - start} ${end - start === 1 ? "night" : "nights"}`;
}

/**
 * How long the booked colour takes to travel the stay, and where each row
 * of it starts, so it reads as one fill running night by night.
 */
function sweepFor(segments: Segment[]) {
  const cells = segments.map((s) => s.to - s.from + 1);
  const count = cells.reduce((sum, n) => sum + n, 0);
  const total = Math.min(Math.max(count * 0.07, 0.32), 0.7);
  // One ease-out across the whole stay: the fill leaves check-in fast and
  // settles into check-out, however many rows it crosses. This is the time
  // at which a cubic ease-out has covered `share` of the stay.
  const at = (share: number) => total * (1 - Math.cbrt(1 - share));
  let before = 0;
  const steps = cells.map((n) => {
    const from = at(before / count);
    before += n;
    return { delay: from, duration: at(before / count) - from };
  });
  return { total, steps };
}

function dayTone(edge: boolean, night: CalendarNight) {
  if (edge) {
    return "";
  }
  if (night.gone) {
    return "text-zinc-300 dark:text-zinc-600";
  }
  return night.blocked
    ? "text-zinc-400 line-through decoration-zinc-300 dark:text-zinc-500 dark:decoration-zinc-600"
    : "text-zinc-900 dark:text-zinc-100";
}

function priceTone(edge: boolean, cheap: boolean, booked: boolean) {
  if (edge && booked) {
    return "text-white/75 dark:text-emerald-950/70";
  }
  if (edge) {
    return "text-white/70 dark:text-zinc-900/60";
  }
  return cheap
    ? "text-emerald-700 dark:text-emerald-400"
    : "text-zinc-500 dark:text-zinc-400";
}

function nightLabel(night: CalendarNight, money: (n: number) => string) {
  if (night.gone) {
    return "already past";
  }
  return night.blocked ? "sold out" : `${money(night.price)} a night`;
}

function DayCell({
  day,
  cell,
  label,
  night,
  cheap,
  edge,
  hoverEnd,
  inStay,
  booked,
  dim,
  edgeDelay,
  focusable,
  money,
  onChoose,
  onKeyDown,
}: {
  day: number;
  cell: number;
  label: number;
  night: CalendarNight;
  cheap: number;
  edge: boolean;
  hoverEnd: boolean;
  inStay: boolean;
  /** The stay is reserved: its ends turn green, the rest of the month rests. */
  booked: boolean;
  dim: boolean;
  /** When this end turns green, so check-out waits for the fill to arrive. */
  edgeDelay: number;
  focusable: boolean;
  money: (n: number) => string;
  onChoose: (day: number) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>, day: number) => void;
}) {
  return (
    <button
      aria-label={`${shortDate(day)}, ${nightLabel(night, money)}`}
      aria-pressed={edge}
      className={cn(
        "group absolute flex flex-col items-center justify-center outline-none transition-opacity duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
        dim && "opacity-35"
      )}
      data-day={day}
      // The grid handles the pointer; this is a click with none behind it, as
      // assistive tech sends.
      onClick={(event) => {
        if (event.detail === 0) {
          onChoose(day);
        }
      }}
      onKeyDown={(event) => onKeyDown(event, day)}
      style={{
        left: `${((cell % 7) / 7) * 100}%`,
        top: Math.floor(cell / 7) * ROW,
        width: `${100 / 7}%`,
        height: ROW,
      }}
      tabIndex={focusable ? 0 : -1}
      type="button"
    >
      <span
        className={cn(
          "relative flex size-11 flex-col items-center justify-center rounded-full leading-none transition-colors duration-150",
          "group-focus-visible:ring-2 group-focus-visible:ring-zinc-400",
          edge &&
            !booked &&
            "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900",
          edge &&
            booked &&
            "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950",
          hoverEnd && "ring-1 ring-zinc-900 ring-inset dark:ring-zinc-100",
          !(edge || inStay || night.blocked) &&
            "group-hover:bg-zinc-100 dark:group-hover:bg-zinc-800"
        )}
        style={
          booked && edge
            ? { transitionDelay: `${edgeDelay}s`, transitionDuration: "250ms" }
            : undefined
        }
      >
        {night.blocked && !(edge || night.gone) && (
          <span
            aria-hidden="true"
            className="absolute inset-1 rounded-full text-zinc-200 dark:text-zinc-700"
            style={{
              backgroundImage:
                "repeating-linear-gradient(135deg, currentColor 0 1px, transparent 1px 5px)",
            }}
          />
        )}
        <span
          className={cn(
            "relative font-medium text-[13px] tabular-nums",
            dayTone(edge, night)
          )}
        >
          {label}
        </span>
        {!night.blocked && (
          <span
            className={cn(
              "relative mt-1 text-[10px] tabular-nums",
              priceTone(edge, night.price <= cheap, booked)
            )}
          >
            {night.price}
          </span>
        )}
      </span>
    </button>
  );
}

/**
 * Reserving fills the stay in green, check-in to check-out, running from
 * row to row as if the pill were drawn again.
 */
function BookedFill({
  segments,
  reduceMotion,
}: {
  segments: Segment[];
  reduceMotion: boolean;
}) {
  const sweep = sweepFor(segments);
  return (
    <AnimatePresence>
      {segments.map((s, i) => (
        <motion.div
          animate={{ clipPath: clipFor(s), opacity: 1 }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 h-11 bg-emerald-100 dark:bg-emerald-950"
          exit={{
            opacity: 0,
            transition: { duration: 0.18, ease: EASE_OUT },
          }}
          // Reduced motion: the green fades in where it lands, no travel.
          initial={
            reduceMotion
              ? { clipPath: clipFor(s), opacity: 0 }
              : {
                  clipPath: clipFor({
                    ...s,
                    to: s.from,
                    roundLeft: true,
                    roundRight: true,
                  }),
                  opacity: 1,
                }
          }
          key={s.row}
          style={{ top: s.row * ROW + (ROW - 44) / 2 }}
          transition={
            reduceMotion
              ? { duration: 0.2, ease: EASE_OUT }
              : {
                  delay: sweep.steps[i].delay,
                  duration: sweep.steps[i].duration,
                  ease: segments.length === 1 ? EASE_OUT : "linear",
                }
          }
        />
      ))}
    </AnimatePresence>
  );
}

/** Its check draws once the green fill reaches check-out. */
function buttonTone(ready: boolean, reserved: boolean, confirmed: boolean) {
  if (confirmed) {
    return "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-800";
  }
  if (reserved) {
    return "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950";
  }
  return ready
    ? "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
    : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600";
}

/**
 * Reserve, then a check that draws once the green fill reaches check-out,
 * then the way back to the month once the stay is booked.
 */
function ReserveButton({
  ready,
  reserved,
  confirmed,
  delay,
  reduceMotion,
  onReserve,
  onChange,
}: {
  ready: boolean;
  reserved: boolean;
  confirmed: boolean;
  delay: number;
  reduceMotion: boolean;
  onReserve: () => void;
  onChange: () => void;
}) {
  let label = "Reserve";
  if (confirmed) {
    label = "Change dates";
  } else if (reserved) {
    label = "Reserved";
  }
  return (
    <button
      aria-disabled={!ready || (reserved && !confirmed)}
      className={cn(
        "flex h-10 min-w-[7.75rem] shrink-0 items-center justify-center gap-1.5 rounded-full px-5 font-medium text-sm outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900",
        buttonTone(ready, reserved, confirmed)
      )}
      onClick={() => {
        if (confirmed) {
          onChange();
        } else if (ready && !reserved) {
          onReserve();
        }
      }}
      type="button"
    >
      {reserved && !confirmed && (
        <svg
          aria-hidden="true"
          className="size-3.5"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2.5}
          viewBox="0 0 24 24"
        >
          <motion.path
            animate={{ pathLength: 1 }}
            d="M20 6 9 17l-5-5"
            initial={{ pathLength: reduceMotion ? 1 : 0 }}
            transition={{
              delay: reduceMotion ? 0 : delay,
              duration: reduceMotion ? 0 : 0.25,
              ease: EASE_OUT,
            }}
          />
        </svg>
      )}
      {label}
    </button>
  );
}

/** Tracks an element's height, so a parent can animate to it. */
function useHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setHeight(entry.borderBoxSize[0].blockSize)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, height] as const;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const longDate = (day: number) =>
  `${DAY_NAMES[new Date(day * DAY_MS).getUTCDay()]}, ${shortDate(day)}`;

/** The demo's booking code, made from the dates. */
function codeFor(start: number, end: number) {
  const n = (start * 2_654_435_761 + end * 40_503) % 2_147_483_647;
  const code = n.toString(36).toUpperCase().padStart(6, "0").slice(-6);
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}

/**
 * The booked step: the month folds away and the stay is left on its own,
 * the pill from the calendar now a short bar between the two dates.
 */
function BookedStay({
  start,
  end,
  code,
  reduceMotion,
}: {
  start: number;
  end: number;
  code: string | null;
  reduceMotion: boolean;
}) {
  const nights = end - start;
  // Reduced motion keeps the fade and drops the rise.
  const enter = (delay: number) => ({
    animate: { opacity: 1, transform: "translateY(0px)" },
    initial: {
      opacity: 0,
      transform: `translateY(${reduceMotion ? 0 : 6}px)`,
    },
    transition: { duration: 0.3, delay, ease: EASE_OUT },
  });
  return (
    <div aria-live="polite" className="px-1 pt-1 pb-2">
      <motion.div className="flex items-center gap-3" {...enter(0.05)}>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950">
          <svg
            aria-hidden="true"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2.5}
            viewBox="0 0 24 24"
          >
            <motion.path
              animate={{ pathLength: 1 }}
              d="M20 6 9 17l-5-5"
              initial={{ pathLength: reduceMotion ? 1 : 0 }}
              transition={{
                delay: reduceMotion ? 0 : 0.2,
                duration: reduceMotion ? 0 : 0.3,
                ease: EASE_OUT,
              }}
            />
          </svg>
        </span>
        <div className="min-w-0 leading-tight">
          <p className="font-medium text-sm text-zinc-900 dark:text-zinc-100">
            You're booked
          </p>
          {code ? (
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Confirmation{" "}
              <span className="font-medium text-zinc-700 tabular-nums dark:text-zinc-300">
                {code}
              </span>
            </p>
          ) : null}
        </div>
      </motion.div>

      <motion.div
        className="mt-5 grid grid-cols-[auto_1fr_auto] items-end gap-3"
        {...enter(0.12)}
      >
        <div className="leading-tight">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Check-in</p>
          <p className="mt-1 font-medium text-sm text-zinc-900 tabular-nums dark:text-zinc-100">
            {longDate(start)}
          </p>
        </div>
        <div className="relative mb-px h-6">
          <motion.div
            animate={{ clipPath: "inset(0% 0% 0% 0% round 12px)" }}
            className="absolute inset-0 flex items-center justify-center rounded-full bg-emerald-100 font-medium text-[11px] text-emerald-700 tabular-nums dark:bg-emerald-950 dark:text-emerald-400"
            initial={{
              clipPath: reduceMotion
                ? "inset(0% 0% 0% 0% round 12px)"
                : "inset(0% 100% 0% 0% round 12px)",
            }}
            transition={{
              delay: reduceMotion ? 0 : 0.22,
              duration: reduceMotion ? 0 : 0.3,
              ease: EASE_OUT,
            }}
          >
            {nights} {nights === 1 ? "night" : "nights"}
          </motion.div>
        </div>
        <div className="text-right leading-tight">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Check-out</p>
          <p className="mt-1 font-medium text-sm text-zinc-900 tabular-nums dark:text-zinc-100">
            {longDate(end)}
          </p>
        </div>
      </motion.div>
    </div>
  );
}

/** The running line under the month: a hint, the stay, or the booking. */
function StatusLine({
  note,
  summary,
  reserved,
  reduceMotion,
}: {
  note: string | null;
  summary: string;
  reserved: boolean;
  reduceMotion: boolean;
}) {
  const fade = { duration: reduceMotion ? 0 : 0.18, ease: EASE_OUT };
  return (
    <div aria-live="polite" className="relative mt-2 h-4 px-1 text-xs">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.p
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            note && "text-orange-700 dark:text-orange-400",
            !note && reserved && "text-emerald-700 dark:text-emerald-400",
            !(note || reserved) && "text-zinc-500 dark:text-zinc-400"
          )}
          exit={{ opacity: 0, y: -4 }}
          initial={{ opacity: 0, y: 4 }}
          key={note ?? summary}
          transition={fade}
        >
          {note ?? summary}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}

/**
 * A date range for booking stays. Every night shows its price, sold-out
 * nights are hatched, and the stay is drawn as one pill that wraps from
 * row to row as you drag across the weeks.
 */
// As variants, so the month that leaves reads the newest direction too.
const MONTH_SLIDE = {
  enter: (direction: number) => ({ opacity: 0, x: 16 * direction }),
  rest: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: -16 * direction }),
};

export default function StayPicker({
  month: initialMonth,
  defaultStay,
  getNight = demoNight,
  minNights = 2,
  currency = "USD",
  locale = "en-US",
  onReserve,
  className,
  ref,
  ...props
}: StayPickerProps) {
  const { view, turn, opening } = useMonth(initialMonth);
  const known = opening !== null;
  // Unknown on the server, where nothing is past yet.
  const now = useSyncExternalStore(never, today, () => 0);
  // Until the visitor picks something, the stay is the one it opened with.
  const [picked, setPicked] = useState<Stay | null>(null);
  const opened = useMemo(() => {
    if (defaultStay) {
      return {
        start: dayFrom(defaultStay.checkIn),
        end: dayFrom(defaultStay.checkOut),
      };
    }
    return opening && getNight === demoNight ? demoStay(opening) : NO_STAY;
  }, [defaultStay, getNight, opening]);
  const { start, end } = picked ?? opened;
  const [direction, setDirection] = useState(1);
  const [hover, setHover] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [reserved, setReserved] = useState(false);
  // Reserving plays in the month first, then the card moves on to the booking.
  const [confirmed, setConfirmed] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [stepRef, stepHeight] = useHeight();
  const reduceMotion = Boolean(useReducedMotion());

  const dragging = useRef(false);
  // The month grid is keyed, so a ref on it goes null once the old month
  // finishes leaving; the card itself stays put.
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const noteTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const confirmTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      clearTimeout(noteTimer.current);
      clearTimeout(confirmTimer.current);
    },
    []
  );

  const first = dayOf(view.year, view.month, 1);
  const daysIn = new Date(Date.UTC(view.year, view.month + 1, 0)).getUTCDate();
  const lead = (new Date(first * DAY_MS).getUTCDay() + 6) % 7;
  const rows = Math.ceil((lead + daysIn) / 7);
  const nights = new Map<number, CalendarNight>();
  const nightOf = (day: number) => {
    let night = nights.get(day);
    if (!night) {
      const given = getNight(isoOf(day));
      const gone = day < now;
      night = { ...given, gone, blocked: given.blocked || gone };
      nights.set(day, night);
    }
    return night;
  };

  const days = Array.from({ length: daysIn }, (_, i) => first + i);
  const prices = days
    .filter((d) => !nightOf(d).blocked)
    .map((d) => nightOf(d).price);
  // The month's lowest price is marked, so the good nights stand out.
  const cheap = prices.length ? Math.min(...prices) : 0;

  const say = (text: string) => {
    setNote(text);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(null), 2600);
  };

  const settle = (from: number, to: number, speak: boolean) => {
    const result = settleStay(from, to, minNights, (d) => nightOf(d).blocked);
    if (speak && result.note) {
      say(result.note);
    }
    return result.end;
  };

  const picking = start !== null && end === null;
  const shownEnd =
    picking && hover !== null && hover > start
      ? settle(start, hover, false)
      : end;

  const begin = (day: number) => {
    if (nightOf(day).blocked) {
      say(nightOf(day).gone ? "That night has passed" : "Sold out that night");
      return;
    }
    setPicked({ start: day, end: null });
    setReserved(false);
  };

  const choose = (day: number) => {
    if (start === null || end !== null || day <= start) {
      begin(day);
      return;
    }
    const out = settle(start, day, true);
    if (out === null) {
      return;
    }
    setPicked({ start, end: out });
    setHover(null);
  };

  const reserve = async (from: number, to: number) => {
    setCode(null);
    if (!onReserve) {
      setCode(codeFor(from, to));
      return;
    }
    const given = await onReserve({
      checkIn: isoOf(from),
      checkOut: isoOf(to),
      total,
    });
    setCode(typeof given === "string" ? given : null);
  };

  const dayAt = (event: PointerEvent) => {
    const el = document.elementFromPoint(event.clientX, event.clientY);
    const cell = el?.closest<HTMLElement>("[data-day]");
    return cell ? Number(cell.dataset.day) : null;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }
    const day = dayAt(event);
    if (day === null) {
      return;
    }
    dragging.current = true;
    // A press on a fresh day starts a stay; a press while picking ends one.
    if (start === null || end !== null || day <= start) {
      begin(day);
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const day = dayAt(event);
    if (day === null) {
      return;
    }
    if (start !== null && end === null) {
      setHover(day);
    }
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) {
      return;
    }
    dragging.current = false;
    const day = dayAt(event);
    if (day !== null && start !== null && day > start && end === null) {
      choose(day);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, day: number) => {
    if (event.key in ARROW_STEP) {
      event.preventDefault();
      const next = day + ARROW_STEP[event.key];
      const focusDay = () =>
        rootRef.current
          ?.querySelector<HTMLElement>(`[data-day="${next}"]`)
          ?.focus();
      if (next < first || next >= first + daysIn) {
        // Off the edge of the month: turn the page, then land on the day.
        go(next < first ? -1 : 1);
        requestAnimationFrame(focusDay);
      } else {
        focusDay();
      }
      if (start !== null && end === null) {
        setHover(next);
      }
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(day);
    }
  };

  const go = (delta: number) => {
    // Every night before this month is gone, so there's nothing to turn to.
    if (delta < 0 && first <= now) {
      return;
    }
    setDirection(delta);
    turn(delta);
  };

  const segments = segmentsFor(start, shownEnd ?? null, first, daysIn, lead);

  const stayNights =
    start !== null && end !== null
      ? Array.from({ length: end - start }, (_, i) => nightOf(start + i).price)
      : [];
  const total = stayNights.reduce((sum, p) => sum + p, 0);
  const money = useMemo(
    () => moneyFormatter(currency, locale),
    [currency, locale]
  );

  const spring = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, duration: 0.35, bounce: 0 };
  const fade = { duration: reduceMotion ? 0 : 0.18, ease: EASE_OUT };
  // Changing step keeps its fade even with reduced motion; only travel goes.
  const stepFade = { duration: 0.18, ease: EASE_OUT };

  const summary = summaryFor(start, end, reserved);
  const sweep = sweepFor(segments);
  // The one day Tab lands on: check-in when it's in this month, else the 1st.
  const tabDay =
    start !== null && start >= first && start < first + daysIn ? start : first;

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-sm select-none rounded-[28px] bg-white p-4 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
        className
      )}
      ref={rootRef}
    >
      {/* The card's height follows its step, so booking folds the month
        away into the stay instead of jumping. */}
      <motion.div
        // The box includes its own 4px padding, top and bottom.
        animate={{ height: stepHeight === null ? "auto" : stepHeight + 8 }}
        className="relative -m-1 overflow-hidden p-1"
        initial={false}
        transition={spring}
      >
        <div ref={stepRef}>
          <AnimatePresence initial={false} mode="popLayout">
            {confirmed && start !== null && end !== null ? (
              <motion.div
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                initial={{ opacity: 1 }}
                key="booked"
                transition={stepFade}
              >
                <BookedStay
                  code={code}
                  end={end}
                  reduceMotion={reduceMotion}
                  start={start}
                />
              </motion.div>
            ) : (
              <motion.div
                animate={{ opacity: 1, filter: "blur(0px)" }}
                // A touch of blur, so the month and the booking read as one
                // change rather than two layers crossing.
                exit={{ opacity: 0, filter: "blur(2px)" }}
                initial={{ opacity: 0, filter: "blur(2px)" }}
                key="pick"
                transition={stepFade}
              >
                <div className="flex items-center justify-between px-1">
                  <div className="relative h-5 flex-1 overflow-hidden">
                    <AnimatePresence
                      custom={direction}
                      initial={false}
                      mode="popLayout"
                    >
                      <motion.p
                        animate="rest"
                        className={cn(
                          "font-medium text-sm text-zinc-900 dark:text-zinc-100",
                          !known && "invisible"
                        )}
                        custom={direction}
                        exit="exit"
                        initial="enter"
                        key={`${view.year}-${view.month}`}
                        transition={fade}
                        variants={MONTH_SLIDE}
                      >
                        {MONTHS[view.month]} {view.year}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                  <div className="flex gap-1">
                    {[-1, 1].map((delta) => (
                      <button
                        aria-label={delta < 0 ? "Previous month" : "Next month"}
                        className="flex size-8 items-center justify-center rounded-full text-zinc-500 outline-none transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:pointer-events-none disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                        disabled={delta < 0 && first <= now}
                        key={delta}
                        onClick={() => go(delta)}
                        type="button"
                      >
                        {delta < 0 ? (
                          <ChevronLeft aria-hidden className="size-4" />
                        ) : (
                          <ChevronRight aria-hidden className="size-4" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-7 text-center text-[11px] text-zinc-500 dark:text-zinc-400">
                  {WEEKDAYS.map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>

                <AnimatePresence
                  custom={direction}
                  initial={false}
                  mode="popLayout"
                >
                  <motion.div
                    animate="rest"
                    className={cn("mt-1", !known && "invisible")}
                    custom={direction}
                    exit="exit"
                    initial="enter"
                    key={`${view.year}-${view.month}`}
                    transition={fade}
                    variants={MONTH_SLIDE}
                  >
                    <div
                      className="relative touch-none"
                      // Booked stays are locked until you choose to change them.
                      inert={reserved}
                      onPointerCancel={() => {
                        dragging.current = false;
                      }}
                      onPointerDown={onPointerDown}
                      onPointerLeave={() => setHover(null)}
                      onPointerMove={onPointerMove}
                      onPointerUp={onPointerUp}
                      style={{ height: rows * ROW }}
                    >
                      {/* The stay: one pill per row, ends rounded only where the stay
                      really starts and stops, so it reads as a single shape. */}
                      {segments.map((s) => (
                        <motion.div
                          animate={{ clipPath: clipFor(s), opacity: 1 }}
                          aria-hidden="true"
                          className={cn(
                            "pointer-events-none absolute inset-x-0 h-11 bg-zinc-100 dark:bg-zinc-800/70",
                            picking && "bg-zinc-100/70 dark:bg-zinc-800/50"
                          )}
                          initial={{
                            clipPath: clipFor({
                              ...s,
                              to: s.from,
                              roundLeft: true,
                              roundRight: true,
                            }),
                            opacity: 0,
                          }}
                          key={s.row}
                          style={{ top: s.row * ROW + (ROW - 44) / 2 }}
                          transition={{ ...spring, opacity: fade }}
                        />
                      ))}

                      {/* Reserving fills the stay in green, check-in to check-out,
                      running from row to row like the pill was drawn. */}
                      <BookedFill
                        reduceMotion={reduceMotion}
                        segments={reserved ? segments : []}
                      />

                      {days.map((day, i) => (
                        <DayCell
                          booked={reserved}
                          cell={i + lead}
                          cheap={cheap}
                          day={day}
                          dim={
                            reserved &&
                            !(
                              start !== null &&
                              end !== null &&
                              day >= start &&
                              day <= end
                            )
                          }
                          edge={
                            day === start ||
                            day === end ||
                            (day === shownEnd && !picking)
                          }
                          edgeDelay={
                            day === end && !reduceMotion ? sweep.total : 0
                          }
                          focusable={day === tabDay}
                          hoverEnd={picking && day === shownEnd}
                          inStay={
                            start !== null &&
                            shownEnd != null &&
                            day > start &&
                            day < shownEnd
                          }
                          key={day}
                          label={i + 1}
                          money={money}
                          night={nightOf(day)}
                          onChoose={choose}
                          onKeyDown={onKeyDown}
                        />
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>

                <StatusLine
                  note={note}
                  reduceMotion={reduceMotion}
                  reserved={reserved}
                  summary={summary}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <div className="mt-3 flex items-center justify-between gap-3 border-zinc-100 border-t px-1 pt-3 dark:border-zinc-800">
        <div className="min-w-0 leading-tight">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Total</p>
          <div className="relative h-6 overflow-hidden">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.p
                animate={{ opacity: 1, y: 0 }}
                className="font-semibold text-lg text-zinc-900 tabular-nums tracking-tight dark:text-zinc-50"
                exit={{ opacity: 0, y: -10 }}
                initial={{ opacity: 0, y: 10 }}
                key={total}
                transition={fade}
              >
                {total ? money(total) : "—"}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
        <ReserveButton
          confirmed={confirmed}
          delay={sweep.total}
          onChange={() => {
            clearTimeout(confirmTimer.current);
            setConfirmed(false);
            setReserved(false);
          }}
          onReserve={() => {
            if (start === null || end === null) {
              return;
            }
            reserve(start, end);
            clearTimeout(noteTimer.current);
            setNote(null);
            setReserved(true);
            // Let the fill reach check-out and the check draw, then move on.
            confirmTimer.current = setTimeout(
              () => setConfirmed(true),
              (reduceMotion ? 0.4 : sweep.total + 0.5) * 1000
            );
          }}
          ready={total > 0}
          reduceMotion={reduceMotion}
          reserved={reserved}
        />
      </div>
    </div>
  );
}
