"use client";

/**
 * @author: @dorianbaffier
 * @description: Line Chart
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const H = 280;
const TOP = 16;
const BOTTOM = 40;
/** Room for the axis numbers, so no line runs through them. */
const LEFT = 42;
const PILL = 92;

export interface LineChartSeries {
  name: string;
  /** Any CSS colour, such as "#6d4ae0" or "var(--chart-1)". */
  color: string;
  /** One value per date. */
  values: number[];
}

export interface LineChartProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  /** One day per point, oldest first, as YYYY-MM-DD. */
  dates?: string[];
  series?: LineChartSeries[];
  /** What was put in on the first day. Pass null to read growth in percent. */
  amount?: number | null;
  /** The day the lines start from, as YYYY-MM-DD. */
  defaultValue?: string;
  onValueChange?: (date: string) => void;
  /** Currency code, such as "EUR". A symbol works too and goes in front. */
  currency?: string;
  /** BCP 47 locale for amounts and dates, such as "fr-FR". */
  locale?: string;
}

const CARD =
  "w-full select-none rounded-3xl border border-zinc-200 bg-white p-5 text-zinc-900 sm:p-6 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100";
const MUTED = "text-zinc-500 dark:text-zinc-400";
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-4 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-950";

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const f = (v: number) => v.toFixed(2);

const useIsoLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Width of an element in pixels, so strokes and type never stretch. */
function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(520);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const read = () => setWidth(Math.max(200, el.clientWidth));
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

interface SpringOptions {
  /** Natural rate, rad/s. Higher settles sooner. */
  rate?: number;
  /** 1 is critically damped; lower gives a little overshoot. */
  damping?: number;
  /** Follow the target exactly, for values under a finger. */
  instant?: boolean;
}

/**
 * Springs a list of numbers towards `target`. Retargeting mid-flight keeps the
 * speed, so nothing restarts. A list of a new length lands at once.
 */
function useSprings(target: number[], options: SpringOptions = {}) {
  const { rate = 18, damping = 1, instant = false } = options;
  const [shown, setShown] = useState(target);
  const sim = useRef({
    x: target,
    v: target.map(() => 0),
    to: target,
    raf: 0,
    last: 0,
  });
  const key = target.map((v) => v.toFixed(4)).join();

  useIsoLayoutEffect(() => {
    const s = sim.current;
    s.to = target;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (instant || still || s.x.length !== target.length) {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.x = target;
      s.v = target.map(() => 0);
      setShown(target);
      return;
    }
    const step = (value: number, i: number, dt: number) => {
      const slices = Math.max(1, Math.ceil(dt * 240));
      const h = dt / slices;
      let x = value;
      for (let k = 0; k < slices; k++) {
        s.v[i] +=
          (-rate * rate * (x - s.to[i]) - 2 * damping * rate * s.v[i]) * h;
        x += s.v[i] * h;
      }
      const near = Math.max(1, Math.abs(s.to[i]));
      if (
        Math.abs(x - s.to[i]) < 0.0005 * near &&
        Math.abs(s.v[i]) < 0.005 * near
      ) {
        s.v[i] = 0;
        return s.to[i];
      }
      return x;
    };
    const tick = (now: number) => {
      const dt = s.last ? Math.min((now - s.last) / 1000, 1 / 30) : 1 / 60;
      s.last = now;
      s.x = s.x.map((x, i) => step(x, i, dt));
      setShown(s.x);
      if (s.x.some((x, i) => x !== s.to[i])) {
        s.raf = requestAnimationFrame(tick);
      } else {
        s.raf = 0;
      }
    };
    // A new target takes over the running loop, speed and all.
    cancelAnimationFrame(s.raf);
    s.last = s.raf ? s.last : 0;
    s.raf = requestAnimationFrame(tick);
  }, [key, instant, rate, damping]);

  useEffect(() => {
    const s = sim.current;
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  return instant || shown.length !== target.length ? target : shown;
}

const CURRENCY_CODE = /^[a-z]{3}$/i;

/** Formats money for a currency code ("EUR"), or a symbol ("€") put in front. */
function moneyFormatter(
  currency: string,
  locale: string,
  options?: Intl.NumberFormatOptions
) {
  const isCode = CURRENCY_CODE.test(currency);
  const number = new Intl.NumberFormat(
    locale,
    isCode ? { style: "currency", currency, ...options } : options
  );
  return (value: number) =>
    isCode ? number.format(value) : `${currency}${number.format(value)}`;
}

/** The round step that cuts `span` into about `count` parts. */
function niceStep(span: number, count: number) {
  const raw = (span || 1) / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((k) => k * pow).find((s) => s >= raw) ?? raw;
}

/** Pushes labels apart so none sit closer than `gap`, staying in lo..hi. */
function spread(ys: number[], gap: number, lo: number, hi: number) {
  const order = ys.map((_, i) => i).sort((a, b) => ys[a] - ys[b] || a - b);
  const out = ys.slice();
  let floor = lo;
  for (const i of order) {
    out[i] = Math.max(ys[i], floor);
    floor = out[i] + gap;
  }
  let ceil = hi;
  for (const i of [...order].reverse()) {
    out[i] = Math.min(out[i], ceil);
    ceil = out[i] - gap;
  }
  return out;
}

/** The value between two days, for an anchor held part way. */
function valueAt(values: number[], i: number) {
  const lo = clamp(Math.floor(i), 0, values.length - 1);
  const hi = Math.min(values.length - 1, lo + 1);
  return lerp(values[lo], values[hi], i - lo);
}

/** Seeded, so server and browser draw the same demo. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647;
  };
}

const DEMO_DAYS = 180;
const DEMO_DATES = Array.from({ length: DEMO_DAYS }, (_, i) =>
  new Date(Date.UTC(2026, 5, 29 + i)).toISOString().slice(0, 10)
);

function walk(seed: number, drift: number, swing: number, dip: number) {
  const random = seeded(seed);
  let v = 100;
  let slow = 0;
  return Array.from({ length: DEMO_DAYS }, (_, i) => {
    slow = slow * 0.92 + (random() - 0.5) * swing;
    const shock = Math.exp(-(((i - 78) / 9) ** 2)) * dip;
    v *=
      1 + drift + slow / 100 + (random() - 0.5) * (swing / 160) - shock / 100;
    return v;
  });
}

const DEMO_COLORS =
  "[--lc-a:#6d4ae0] [--lc-b:#18181b] [--lc-c:#e0662b] [--lc-d:#a1a1aa] dark:[--lc-a:#a18bff] dark:[--lc-b:#fafafa] dark:[--lc-c:#ff8a4f] dark:[--lc-d:#71717a]";
const DEMO_SERIES: LineChartSeries[] = [
  {
    name: "Tech fund",
    color: "var(--lc-a)",
    values: walk(9, 0.0027, 0.42, 1.5),
  },
  {
    name: "World index",
    color: "var(--lc-b)",
    values: walk(31, 0.0011, 0.2, 0.7),
  },
  { name: "Gold", color: "var(--lc-c)", values: walk(58, 0.0009, 0.24, -0.55) },
  {
    name: "Bonds",
    color: "var(--lc-d)",
    values: walk(17, 0.0002, 0.07, -0.05),
  },
];

/** Drag the day you started, and every line starts again from zero there. */
export default function LineChart({
  dates = DEMO_DATES,
  series = DEMO_SERIES,
  amount = 10_000,
  defaultValue,
  onValueChange,
  currency = "USD",
  locale = "en-US",
  className,
  ...props
}: LineChartProps) {
  const uid = useId();
  const [ref, width] = useWidth<HTMLDivElement>();
  const last = Math.max(1, dates.length - 1);
  // The last stretch stays free, so the lines always have room to run.
  const maxStart = Math.max(0, last - Math.max(1, Math.round(last * 0.08)));
  // Empty until it is dragged, so data that loads later still gets its start.
  const [start, setStart] = useState<number | null>(null);
  const found = defaultValue ? dates.indexOf(defaultValue) : -1;
  const [dragging, setDragging] = useState(false);
  const anchor = clamp(
    start ?? (found < 0 ? Math.round(last * 0.49) : found),
    0,
    maxStart
  );

  const money = moneyFormatter(currency, locale, { maximumFractionDigits: 0 });
  const percent = (value: number, digits: number) =>
    new Intl.NumberFormat(locale, {
      style: "percent",
      signDisplay: "exceptZero",
      maximumFractionDigits: digits,
    }).format(value / 100);
  const read = (growth: number) =>
    amount === null ? percent(growth, 1) : money(amount * (1 + growth / 100));
  const day = (index: number) =>
    new Date(
      `${dates[clamp(Math.round(index), 0, last)]}T00:00:00Z`
    ).toLocaleDateString(locale, {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });

  // Under the finger the anchor is exact; the scale eases after it.
  const [at] = useSprings([anchor], { instant: dragging, rate: 22 });
  const growth = series.map((s) => {
    const base = valueAt(s.values, at) || 1;
    return s.values.map((v) => (v / base - 1) * 100);
  });
  const seen = growth.flat();
  const low = Math.min(0, ...seen);
  const high = Math.max(0, ...seen);
  const air = (high - low || 1) * 0.04;
  const [lo, hi] = useSprings([low - air, high + air], { rate: 16 });

  const ends = growth.map((g) => g.at(-1) ?? 0);
  const best = ends.indexOf(Math.max(...ends));
  const longest = Math.max(
    ...series.map((s) => s.name.length * 5.9),
    ...ends.map((v) => read(v).length * 7.4)
  );
  const right = width - Math.min(longest + 20, width * 0.38);
  const xOf = (i: number) => LEFT + (i / last) * (right - LEFT);
  const yOf = (v: number) =>
    TOP + (1 - (v - lo) / (hi - lo)) * (H - TOP - BOTTOM);
  const labelY = useSprings(
    spread(ends.map(yOf), 38, TOP + 10, H - BOTTOM - 10),
    { rate: 24 }
  );
  const x = xOf(at);
  const zero = yOf(0);
  const step = niceStep(hi - lo, 4);
  const grid: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) {
    grid.push(Math.round(v * 1000) / 1000);
  }
  const line = (values: number[]) =>
    values.map((v, i) => `${i ? "L" : "M"}${f(xOf(i))} ${f(yOf(v))}`).join("");

  const set = (index: number) => {
    const next = clamp(index, 0, maxStart);
    if (Math.round(next) !== Math.round(anchor)) {
      onValueChange?.(dates[Math.round(next)]);
    }
    setStart(next);
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    set(((event.clientX - box.left - LEFT) / (right - LEFT)) * last);
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const far = Math.max(1, Math.round(last * 0.08));
    const by: Record<string, number> = {
      ArrowLeft: event.shiftKey ? -7 : -1,
      ArrowDown: event.shiftKey ? -7 : -1,
      ArrowRight: event.shiftKey ? 7 : 1,
      ArrowUp: event.shiftKey ? 7 : 1,
      PageDown: -far,
      PageUp: far,
      Home: -last,
      End: last,
    };
    if (event.key in by) {
      event.preventDefault();
      set(Math.round(anchor) + by[event.key]);
    }
  };

  if (dates.length < 2 || !series.length) {
    return (
      <div className={cn(CARD, DEMO_COLORS, className)} {...props}>
        <p className={cn("text-sm", MUTED)}>No data yet</p>
        {/* Same key as the plot, so its width is still watched once data lands. */}
        <div className="mt-14" key="plot" ref={ref} style={{ height: H }} />
      </div>
    );
  }

  return (
    <div className={cn(CARD, DEMO_COLORS, className)} {...props}>
      <p className={cn("text-sm", MUTED)}>
        {amount === null ? "Since" : `If you had put in ${money(amount)} on`}{" "}
        <span className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
          {day(at)}
        </span>
      </p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <p className="font-semibold text-3xl tabular-nums tracking-tight">
          {read(ends[best] ?? 0)}
        </p>
        <p className={cn("text-sm", MUTED)}>
          {amount === null
            ? series[best]?.name
            : `in ${series[best]?.name} today`}
        </p>
      </div>

      <div
        aria-label="Start day"
        aria-valuemax={maxStart}
        aria-valuemin={0}
        aria-valuenow={Math.round(anchor)}
        aria-valuetext={`${day(anchor)}. ${series.map((s, i) => `${s.name} ${read(ends[i])}`).join(", ")}`}
        className={cn(
          "relative mt-5 touch-pan-y rounded-lg",
          dragging ? "cursor-grabbing" : "cursor-ew-resize",
          FOCUS
        )}
        key="plot"
        onKeyDown={key}
        onLostPointerCapture={() => {
          setDragging(false);
          setStart(Math.round(anchor));
        }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          move(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            setDragging(true);
            move(event);
          }
        }}
        ref={ref}
        role="slider"
        style={{ height: H }}
        tabIndex={0}
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 overflow-visible"
          height={H}
          width={width}
        >
          <defs>
            <clipPath id={`${uid}after`}>
              <rect
                height={H}
                width={Math.max(0, right - x + 6)}
                x={x}
                y={-10}
              />
            </clipPath>
            <linearGradient id={`${uid}wash`} x1="0" x2="0" y1="0" y2="1">
              <stop
                offset="0"
                style={{ stopColor: series[best]?.color, stopOpacity: 0.2 }}
              />
              <stop
                offset="1"
                style={{ stopColor: series[best]?.color, stopOpacity: 0 }}
              />
            </linearGradient>
          </defs>
          {grid.map((v) => (
            <g key={v}>
              {v !== 0 && (
                <line
                  className="stroke-zinc-100 dark:stroke-zinc-900"
                  x1={LEFT}
                  x2={right}
                  y1={yOf(v)}
                  y2={yOf(v)}
                />
              )}
              <text
                className="fill-zinc-500 text-[11px] tabular-nums dark:fill-zinc-400"
                x={0}
                y={yOf(v) + 4}
              >
                {percent(v, step < 1 ? 1 : 0)}
              </text>
            </g>
          ))}
          {[0, last].map((i) => (
            <text
              className="fill-zinc-500 text-[11px] tabular-nums dark:fill-zinc-400"
              key={i}
              opacity={clamp((Math.abs(x - xOf(i)) - PILL) / 16, 0, 1)}
              textAnchor={i ? "end" : "start"}
              x={xOf(i)}
              y={H - 11}
            >
              {day(i)}
            </text>
          ))}
          {/* Lost or won since the start: only the line in front is washed. */}
          {best >= 0 && (
            <path
              clipPath={`url(#${uid}after)`}
              d={`${line(growth[best])}L${f(right)} ${f(zero)}L${LEFT} ${f(zero)}Z`}
              fill={`url(#${uid}wash)`}
            />
          )}
          <line
            className="stroke-zinc-400 dark:stroke-zinc-600"
            x1={LEFT}
            x2={right}
            y1={zero}
            y2={zero}
          />
          {series.map((s, i) => {
            const d = line(growth[i]);
            const y = yOf(ends[i]);
            return (
              <g key={s.name}>
                <path
                  d={d}
                  fill="none"
                  opacity={0.2}
                  strokeWidth={1.5}
                  style={{ stroke: s.color }}
                />
                <path
                  clipPath={`url(#${uid}after)`}
                  d={d}
                  fill="none"
                  strokeLinejoin="round"
                  strokeWidth={i === best ? 2.5 : 1.75}
                  style={{ stroke: s.color }}
                />
                {/* Ties each end to its name when the names are pushed apart. */}
                <path
                  d={`M${f(right)} ${f(y)}C${f(right + 9)} ${f(y)} ${f(right + 4)} ${f(labelY[i])} ${f(right + 13)} ${f(labelY[i])}`}
                  fill="none"
                  opacity={0.5}
                  strokeWidth={1.25}
                  style={{ stroke: s.color }}
                />
                <circle
                  className="stroke-white dark:stroke-zinc-950"
                  cx={right}
                  cy={y}
                  r={4.5}
                  strokeWidth={2}
                  style={{ fill: s.color }}
                />
              </g>
            );
          })}
          <line
            className="stroke-zinc-900 dark:stroke-zinc-100"
            strokeWidth={1.5}
            x1={x}
            x2={x}
            y1={0}
            y2={H - 30}
          />
          <circle
            className="fill-zinc-900 stroke-white dark:fill-zinc-100 dark:stroke-zinc-950"
            cx={x}
            cy={zero}
            r={6}
            strokeWidth={2.5}
          />
        </svg>
        {series.map((s, i) => (
          <div
            className="pointer-events-none absolute top-0 left-0"
            key={s.name}
            style={{
              transform: `translate(${right + 17}px, ${labelY[i] - 15}px)`,
              width: width - right - 10,
            }}
          >
            <span className="block whitespace-nowrap font-semibold text-[13px] tabular-nums leading-4">
              {read(ends[i])}
            </span>
            <span
              className={cn("block truncate text-[11px] leading-[14px]", MUTED)}
            >
              {s.name}
            </span>
          </div>
        ))}
        {/* The handle: grip and date in one pill, kept inside the plot. */}
        <div
          className="pointer-events-none absolute bottom-0 left-0 flex h-[30px] items-center justify-center gap-2 rounded-full bg-zinc-900 font-medium text-white text-xs tabular-nums dark:bg-zinc-100 dark:text-zinc-900"
          style={{
            width: PILL,
            transform: `translateX(${clamp(x - PILL / 2, -8, right - PILL / 2)}px)`,
          }}
        >
          <span aria-hidden className="flex gap-[3px] opacity-50">
            <span className="h-2.5 w-px bg-current" />
            <span className="h-2.5 w-px bg-current" />
          </span>
          {day(at)}
        </div>
      </div>
    </div>
  );
}
