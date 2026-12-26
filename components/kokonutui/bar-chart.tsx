"use client";

/**
 * @author: @dorianbaffier
 * @description: Bar Chart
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
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const H = 264;
const TOP = 12;
const BOTTOM = 26;
// Numbers sprung per segment: x, width, base, height and how round its top is.
const PARTS = 5;

const LAYOUTS = [
  { id: "stacked", label: "Stacked" },
  { id: "grouped", label: "Side by side" },
  { id: "share", label: "Share" },
] as const;

export type BarChartLayout = (typeof LAYOUTS)[number]["id"];

export interface BarChartSeries {
  name: string;
  /** Any CSS colour, such as "#e0478f" or "var(--chart-1)". */
  color: string;
  /** One value per label. */
  values: number[];
}

export interface BarChartProps
  extends Omit<ComponentProps<"div">, "children" | "title" | "defaultValue"> {
  title?: string;
  /** What each bar stands for, such as months. */
  labels?: string[];
  series?: BarChartSeries[];
  value?: BarChartLayout;
  defaultValue?: BarChartLayout;
  onValueChange?: (layout: BarChartLayout) => void;
  format?: "currency" | "number";
  /** Currency code, such as "EUR". A symbol works too and goes in front. */
  currency?: string;
  /** BCP 47 locale for amounts, such as "fr-FR". */
  locale?: string;
}

const CARD =
  "w-full select-none rounded-3xl border border-zinc-200 bg-white p-5 text-zinc-900 sm:p-6 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100";
const MUTED = "text-zinc-500 dark:text-zinc-400";
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-4 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-950";

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const sum = (values: number[]) => values.reduce((s, v) => s + v, 0);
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
  /** Seconds each value waits before it starts. */
  delay?: (index: number) => number;
}

/**
 * Springs a list of numbers towards `target`. Retargeting mid-flight keeps the
 * speed, so nothing restarts. A list of a new length lands at once.
 */
function useSprings(target: number[], options: SpringOptions = {}) {
  const { rate = 18, damping = 1, instant = false, delay } = options;
  const [shown, setShown] = useState(target);
  const sim = useRef({
    x: target,
    v: target.map(() => 0),
    wait: target.map(() => 0),
    to: target,
    raf: 0,
    last: 0,
  });
  const delayRef = useRef(delay);
  delayRef.current = delay;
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
      s.wait = target.map(() => 0);
      setShown(target);
      return;
    }
    s.wait = target.map((_, i) => delayRef.current?.(i) ?? 0);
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
      s.x = s.x.map((x, i) => {
        if (s.wait[i] > 0) {
          s.wait[i] -= dt;
          return x;
        }
        return step(x, i, dt);
      });
      setShown(s.x);
      if (s.x.some((x, i) => x !== s.to[i] || s.wait[i] > 0)) {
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

/** A bar with a rounded top and a foot rounded by `foot`. */
function barPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  foot = 0
) {
  const height = Math.max(0, h);
  const a = Math.min(r, w / 2, height);
  const b = Math.min(foot, w / 2, Math.max(0, height - a));
  return `M${f(x)} ${f(y + a)}a${f(a)} ${f(a)} 0 0 1 ${f(a)} ${f(-a)}h${f(w - a * 2)}a${f(a)} ${f(a)} 0 0 1 ${f(a)} ${f(a)}v${f(height - a - b)}a${f(b)} ${f(b)} 0 0 1 ${f(-b)} ${f(b)}h${f(-(w - b * 2))}a${f(b)} ${f(b)} 0 0 1 ${f(-b)} ${f(-b)}Z`;
}

const DEMO_LABELS = ["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DEMO_COLORS =
  "[--bc-a:#8c1d5b] [--bc-b:#e0478f] [--bc-c:#f3b3cf] dark:[--bc-a:#f9c4dc] dark:[--bc-b:#ea5a9d] dark:[--bc-c:#8f2f62]";
const DEMO_SERIES: BarChartSeries[] = [
  {
    name: "Enterprise",
    color: "var(--bc-a)",
    values: [12_000, 14_000, 13_000, 19_000, 24_000, 23_000, 31_000, 38_000],
  },
  {
    name: "Team",
    color: "var(--bc-b)",
    values: [21_000, 23_000, 27_000, 26_000, 31_000, 36_000, 38_000, 41_000],
  },
  {
    name: "Solo",
    color: "var(--bc-c)",
    values: [18_000, 17_000, 19_000, 16_000, 18_000, 15_000, 17_000, 14_000],
  },
];

/** The same bars, rearranged: every segment walks to its next place. */
export default function BarChart({
  title = "Revenue by plan",
  labels = DEMO_LABELS,
  series = DEMO_SERIES,
  value,
  defaultValue = "stacked",
  onValueChange,
  format = "currency",
  currency = "USD",
  locale = "en-US",
  className,
  ...props
}: BarChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [inner, setInner] = useState(defaultValue);
  const layout = value ?? inner;
  // The series pulled down to the baseline, where it is easiest to compare.
  const [first, setFirst] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  const count = labels.length;
  const many = series.length;
  const at = clamp(hover ?? count - 1, 0, Math.max(0, count - 1));
  const base = first < many ? first : 0;
  const order = [base, ...series.map((_, i) => i).filter((i) => i !== base)];
  const rows = labels.map((_, m) =>
    series.map((s) => Math.max(0, s.values[m] ?? 0))
  );

  const compact: Intl.NumberFormatOptions = { notation: "compact" };
  const show =
    format === "currency"
      ? moneyFormatter(currency, locale, compact)
      : moneyFormatter("", locale, compact);
  const share = (v: number) =>
    new Intl.NumberFormat(locale, {
      style: "percent",
      maximumFractionDigits: 0,
    }).format(v);

  const highest = {
    stacked: Math.max(...rows.map(sum), 0),
    grouped: Math.max(...rows.flat(), 0),
    share: 1,
  }[layout];
  const step = layout === "share" ? 0.25 : niceStep(highest, 5);
  const max = layout === "share" ? 1 : Math.ceil(highest / step) * step || 1;
  const grid = Array.from(
    { length: Math.round(max / step) + 1 },
    (_, i) => i * step
  );
  const tick = (v: number) => (layout === "share" ? share(v) : show(v));

  const left = Math.max(...grid.map((v) => tick(v).length)) * 6.4 + 12;
  const plot = H - TOP - BOTTOM;
  const slot = (width - left) / Math.max(1, count);
  const thick =
    layout === "grouped"
      ? Math.min(slot * 0.74, many * 20)
      : Math.min(slot * 0.62, 40);
  // Labels that would touch step aside, counted back from the latest.
  const widest = Math.max(0, ...labels.map((l) => l.length)) * 6.2 + 8;
  const every = Math.max(1, Math.ceil(widest / slot));

  const target = rows.flatMap((row, m) => {
    const total = sum(row) || 1;
    const x0 = left + slot * (m + 0.5) - thick / 2;
    return row.flatMap((amount, s) => {
      const place = order.indexOf(s);
      if (layout === "grouped") {
        const w = Math.max(1, (thick - 2 * (many - 1)) / many);
        return [x0 + place * (w + 2), w, 0, (amount / max) * plot, 1];
      }
      const under = sum(order.slice(0, place).map((o) => row[o]));
      const unit = layout === "share" ? total : max;
      return [
        x0,
        thick,
        (under / unit) * plot,
        (amount / unit) * plot,
        place === many - 1 ? 1 : 0,
      ];
    });
  });
  // Bars follow one another by a hair, so the move reads left to right.
  const shown = useSprings(target, {
    rate: 17,
    damping: 0.88,
    delay: (i) => Math.min(0.15, Math.floor(i / (many * PARTS || 1)) * 0.018),
  });

  const total = sum(rows[at] ?? []);
  const arrange = (next: BarChartLayout) => {
    setInner(next);
    onValueChange?.(next);
  };
  const point = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setHover(
      clamp(Math.floor((event.clientX - box.left - left) / slot), 0, count - 1)
    );
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const to: Record<string, number> = {
      ArrowLeft: at - 1,
      ArrowDown: at - 1,
      ArrowRight: at + 1,
      ArrowUp: at + 1,
      Home: 0,
      End: count - 1,
    };
    if (event.key in to) {
      event.preventDefault();
      setHover(clamp(to[event.key], 0, count - 1));
    } else if (event.key === "Escape") {
      setHover(null);
    }
  };

  return (
    <div className={cn(CARD, DEMO_COLORS, className)} {...props}>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div>
          <p className={cn("text-sm", MUTED)}>{title}</p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="font-semibold text-3xl tabular-nums tracking-tight">
              {show(total)}
            </p>
            <p className={cn("text-sm", MUTED)}>{labels[at]}</p>
          </div>
        </div>
        <fieldset
          aria-label="Arrange bars"
          className="relative grid shrink-0 grid-cols-3 rounded-full bg-zinc-100 p-0.5 text-xs dark:bg-zinc-900"
        >
          <span
            aria-hidden
            className="absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:bg-zinc-700"
            style={{
              transform: `translateX(${LAYOUTS.findIndex((l) => l.id === layout) * 100}%)`,
            }}
          />
          {LAYOUTS.map((option) => (
            <button
              aria-pressed={option.id === layout}
              className={cn(
                "relative rounded-full px-3 py-1.5 font-medium outline-none transition-colors duration-150 ease-out after:absolute after:inset-x-0 after:-inset-y-2 focus-visible:ring-2 focus-visible:ring-zinc-400",
                option.id === layout
                  ? "text-zinc-900 dark:text-zinc-50"
                  : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              )}
              key={option.id}
              onClick={() => arrange(option.id)}
              type="button"
            >
              {option.label}
            </button>
          ))}
        </fieldset>
      </div>

      <div
        aria-label={`${title}. Arrow keys read each bar.`}
        aria-valuemax={count}
        aria-valuemin={1}
        aria-valuenow={at + 1}
        aria-valuetext={`${labels[at]}: ${series.map((s, i) => `${s.name} ${show(rows[at]?.[i] ?? 0)}`).join(", ")}`}
        className={cn("relative mt-5 touch-pan-y rounded-lg", FOCUS)}
        onBlur={() => setHover(null)}
        onKeyDown={key}
        onPointerDown={point}
        onPointerLeave={() => setHover(null)}
        onPointerMove={point}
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
          {grid.map((v) => {
            const y = TOP + (1 - v / max) * plot;
            return (
              <g key={`${layout}${v}`}>
                <line
                  className={
                    v
                      ? "stroke-zinc-100 dark:stroke-zinc-900"
                      : "stroke-zinc-300 dark:stroke-zinc-700"
                  }
                  x1={left}
                  x2={width}
                  y1={y}
                  y2={y}
                />
                <text
                  className="fill-zinc-500 text-[11px] tabular-nums starting:opacity-0 transition-opacity duration-300 dark:fill-zinc-400"
                  x={0}
                  y={y + 4}
                >
                  {tick(v)}
                </text>
              </g>
            );
          })}
          {labels.map((label, m) => (
            <g
              className="transition-opacity duration-150 ease-out"
              key={label}
              opacity={hover === null || at === m ? 1 : 0.35}
            >
              {series.map((s, i) => {
                const k = (m * many + i) * PARTS;
                const [x, w, foot, h, round] = shown.slice(k, k + PARTS);
                // Touching segments keep a 2px gap of card between them.
                const lifted = foot > 1;
                return (
                  <path
                    d={barPath(
                      x,
                      TOP + plot - foot - h,
                      Math.max(0, w),
                      h - (lifted ? 2 : 0),
                      1.5 + clamp(round, 0, 1) * 4,
                      lifted ? 1.5 : 0
                    )}
                    key={s.name}
                    style={{ fill: s.color }}
                  />
                );
              })}
              {((count - 1 - m) % every === 0 || hover === m) && (
                <text
                  className={cn(
                    "text-[11px] transition-colors duration-150",
                    at === m
                      ? "fill-zinc-900 dark:fill-zinc-100"
                      : "fill-zinc-500 dark:fill-zinc-400"
                  )}
                  textAnchor="middle"
                  x={left + slot * (m + 0.5)}
                  y={H - 5}
                >
                  {label}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>

      <ul className="-mx-2 mt-4 -mb-2 grid grid-cols-[repeat(auto-fit,minmax(92px,1fr))] gap-1">
        {series.map((s, i) => (
          <li key={s.name}>
            <button
              aria-label={`Put ${s.name} on the baseline`}
              aria-pressed={base === i}
              className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left outline-none transition-colors duration-150 ease-out hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:hover:bg-zinc-900"
              onClick={() => setFirst(i)}
              type="button"
            >
              <span
                aria-hidden
                className="h-8 w-1 shrink-0 rounded-full"
                style={{ background: s.color }}
              />
              <span className="min-w-0">
                <span className="block font-medium text-sm tabular-nums leading-5">
                  {layout === "share"
                    ? share((rows[at]?.[i] ?? 0) / (total || 1))
                    : show(rows[at]?.[i] ?? 0)}
                </span>
                <span className={cn("block truncate text-xs", MUTED)}>
                  {s.name}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
