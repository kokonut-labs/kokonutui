"use client";

/**
 * @author: @dorianbaffier
 * @description: Drilldown Chart
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { ChevronLeft } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const H = 280;
const TOP = 26;
const BOTTOM = 26;
// Share of its slot a bar fills.
const FILL = 0.7;
// Spring rate of the zoom, rad/s.
const RATE = 11;

export interface DrilldownBar {
  label: string;
  /** Shorter text for the axis. An empty string prints nothing. */
  tick?: string;
  value: number;
  /** The bars this one opens into. */
  children?: DrilldownBar[];
}

export interface DrilldownChartProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  title?: string;
  /** Name of the top level, such as the year. */
  root?: string;
  data?: DrilldownBar[];
  /** What a bar is at each level, such as ["month", "day", "hour"]. */
  levels?: string[];
  /** Called with the index of every open bar, from the top down. */
  onPathChange?: (path: number[]) => void;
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
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sum = (values: number[]) => values.reduce((s, v) => s + v, 0);
const f = (v: number) => v.toFixed(2);
const smooth = (t: number) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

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

/** A bar with a rounded top. */
function barPath(x: number, y: number, w: number, h: number, r: number) {
  const height = Math.max(0, h);
  const a = Math.min(r, w / 2, height);
  return `M${f(x)} ${f(y + a)}a${f(a)} ${f(a)} 0 0 1 ${f(a)} ${f(-a)}h${f(w - a * 2)}a${f(a)} ${f(a)} 0 0 1 ${f(a)} ${f(a)}v${f(height - a)}h${f(-w)}Z`;
}

/** The axis text, thinned out evenly until nothing touches. */
function axisTicks(bars: DrilldownBar[], slot: number) {
  const text = bars.map((bar) => bar.tick ?? bar.label);
  const filled = text.flatMap((t, i) => (t ? [i] : []));
  const gap = filled.length > 1 ? (filled[1] - filled[0]) * slot : slot;
  const widest = Math.max(0, ...text.map((t) => t.length)) * 6 + 5;
  const every = Math.max(1, Math.ceil(widest / gap));
  const kept = new Set(filled.filter((_, i) => i % every === 0));
  return text.map((t, i) => (kept.has(i) ? t : ""));
}

/** Seeded, so server and browser draw the same demo. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647;
  };
}

const DEMO_MONTHS = [
  { name: "January", days: 31, level: 310 },
  { name: "February", days: 28, level: 295 },
  { name: "March", days: 31, level: 360 },
  { name: "April", days: 30, level: 342 },
  { name: "May", days: 31, level: 395 },
  { name: "June", days: 30, level: 430 },
  { name: "July", days: 31, level: 388 },
  { name: "August", days: 31, level: 352 },
  { name: "September", days: 30, level: 446 },
  { name: "October", days: 31, level: 498 },
  { name: "November", days: 30, level: 640 },
  { name: "December", days: 31, level: 585 },
];
const DEMO_LEVELS = ["month", "day", "hour"];

// Sales for every hour of the year, added up as you go up a level.
const DEMO_DATA: DrilldownBar[] = (() => {
  const random = seeded(2026);
  return DEMO_MONTHS.map(({ name, days, level }, m) => {
    const short = name.slice(0, 3);
    const children = Array.from({ length: days }, (_, d) => {
      const weekend = (d + m * 2 + 3) % 7 > 4;
      const event = m === 10 && d >= 26 ? 2.6 : 1;
      const base =
        level * (weekend ? 0.62 : 1.05) * (0.7 + random() * 0.6) * event;
      const hours = Array.from({ length: 24 }, (_unused, h) => {
        const noon = Math.exp(-(((h - 12) / 3.4) ** 2));
        const night = Math.exp(-(((h - 20) / 2.4) ** 2)) * 1.25;
        const label = `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
        return {
          label,
          tick: h % 6 === 0 ? label : "",
          value: base * (0.02 + noon + night) * 0.11 * (0.75 + random() * 0.5),
        };
      });
      return {
        label: `${short} ${d + 1}`,
        tick: d === 0 || (d + 1) % 5 === 0 ? `${d + 1}` : "",
        value: sum(hours.map((hour) => hour.value)),
        children: hours,
      };
    });
    return {
      label: name,
      tick: short,
      value: sum(children.map((day) => day.value)),
      children,
    };
  });
})();

const barsAt = (data: DrilldownBar[], path: number[]) =>
  path.reduce((bars, i) => bars[i]?.children ?? [], data);

/**
 * Springs the zoom open (1) or closed (0), and can turn round half way.
 * `t` is how far the last opened bar has opened.
 */
function useZoom(onClosed: () => void) {
  const [t, setT] = useState(1);
  const spring = useRef({ t: 1, v: 0, to: 1, raf: 0, last: 0 });

  useEffect(() => {
    const s = spring.current;
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  const run = (to: 0 | 1, start?: number) => {
    const s = spring.current;
    s.to = to;
    if (start !== undefined) {
      s.t = start;
      s.v = 0;
      setT(start);
    }
    const finish = () => {
      s.raf = 0;
      s.v = 0;
      s.t = 1;
      if (s.to === 0) {
        s.to = 1;
        onClosed();
      }
      setT(1);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      cancelAnimationFrame(s.raf);
      finish();
      return;
    }
    const tick = (now: number) => {
      const dt = s.last ? Math.min((now - s.last) / 1000, 1 / 30) : 1 / 60;
      s.last = now;
      for (let i = 0; i < 6; i++) {
        s.v += (-RATE * RATE * (s.t - s.to) - 2 * RATE * s.v) * (dt / 6);
        s.t += s.v * (dt / 6);
      }
      if (Math.abs(s.t - s.to) < 0.002 && Math.abs(s.v) < 0.02) {
        finish();
        return;
      }
      setT(clamp(s.t, 0, 1));
      s.raf = requestAnimationFrame(tick);
    };
    if (!s.raf) {
      s.last = 0;
      s.raf = requestAnimationFrame(tick);
    }
  };

  return { t, run, closing: () => spring.current.to === 0 };
}

function hintFor(level: string | undefined, opens: boolean) {
  if (opens) {
    return `Press a ${level ?? "bar"} to open it.`;
  }
  return level ? `One bar for each ${level}.` : "";
}

/** The window onto the parent's axis, narrowing to the opened slot. */
function zoomInto(from: number, count: number, width: number, k: number) {
  const span = count ** -k;
  const left =
    count > 1 ? ((from * width) / count) * ((1 - span) / (1 - 1 / count)) : 0;
  return (x: number) => (x - left) / span;
}

/** Turns a key into the bar it moves to, if any. */
function barFor(key: string, active: number | null, count: number) {
  const next = (active ?? -1) + 1;
  const before = (active ?? count) - 1;
  const to: Record<string, number> = {
    ArrowLeft: before,
    ArrowDown: before,
    ArrowRight: next,
    ArrowUp: next,
    Home: 0,
    End: count - 1,
  };
  return key in to ? clamp(to[key], 0, count - 1) : null;
}

/** The level we came from, sliding off to the sides. */
function Leaving({
  bars,
  from,
  k,
  max,
  ticks,
  width,
  zoom,
}: {
  bars: DrilldownBar[];
  from: number;
  k: number;
  max: number;
  ticks: string[];
  width: number;
  zoom: (x: number) => number;
}) {
  const slot = width / bars.length;
  return bars.map((bar, i) => {
    const h = (bar.value / max) * (H - TOP - BOTTOM);
    const x0 = zoom(slot * (i + (1 - FILL) / 2));
    const x1 = zoom(slot * (i + (1 + FILL) / 2));
    if (x1 < -4 || x0 > width + 4 || (i === from && k > 0.04)) {
      return null;
    }
    return (
      <g key={bar.label} opacity={i === from ? 1 : 1 - smooth(k * 1.3)}>
        <path
          d={barPath(x0, H - BOTTOM - h, x1 - x0, h, 5)}
          style={{ fill: bar.value === max ? "var(--deep)" : "var(--bar)" }}
        />
        <text
          className="fill-zinc-500 text-[11px] tabular-nums dark:fill-zinc-400"
          textAnchor="middle"
          x={(x0 + x1) / 2}
          y={H - 6}
        >
          {ticks[i]}
        </text>
      </g>
    );
  });
}

/** The opened bar, cut into its parts, which then take their own height. */
function Arriving({
  bars,
  active,
  from,
  k,
  max,
  opened,
  slot,
  ticks,
  tip,
  zoom,
}: {
  bars: DrilldownBar[];
  active: number | null;
  from: number;
  k: number;
  max: number;
  /** Height of the bar they came out of. */
  opened: number;
  /** Width the parent gave it. */
  slot: number;
  ticks: string[];
  tip: number;
  zoom: (x: number) => number;
}) {
  const m = bars.length;
  const wide = slot * lerp(FILL, 1, k);
  const start = from * slot + (slot - wide) / 2;
  const rise = smooth((k - 0.3) / 0.7);
  return bars.map((bar, j) => {
    const h = lerp(opened, (bar.value / max) * (H - TOP - BOTTOM), rise);
    const x0 = zoom(start + (j / m) * wide);
    const size = zoom(start + ((j + 1) / m) * wide) - x0;
    const w = size * lerp(1, FILL, smooth(k));
    const x = x0 + (size - w) / 2;
    // The first and last of many would hang off the edge if centred.
    const first = m > 12 && j === 0;
    const last = m > 12 && j === m - 1;
    let anchor: "start" | "middle" | "end" = "middle";
    let at = x + w / 2;
    if (first) {
      anchor = "start";
      at = x;
    } else if (last) {
      anchor = "end";
      at = x + w;
    }
    return (
      <g key={bar.label}>
        <path
          className="transition-[fill] duration-150 ease-out"
          d={barPath(x, H - BOTTOM - h, w, h, Math.min(5, w / 3) * k)}
          style={{ fill: j === tip ? "var(--deep)" : "var(--bar)" }}
        />
        <text
          className={cn(
            "text-[11px] tabular-nums",
            j === active
              ? "fill-zinc-900 dark:fill-zinc-100"
              : "fill-zinc-500 dark:fill-zinc-400"
          )}
          opacity={smooth((k - 0.5) * 2)}
          textAnchor={anchor}
          x={at}
          y={H - 6}
        >
          {ticks[j]}
        </text>
      </g>
    );
  });
}

function BackButton({
  to,
  hidden,
  onClick,
}: {
  to: string;
  hidden: boolean;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={`Back to ${to}`}
      className={cn(
        "relative flex h-8 shrink-0 items-center gap-1 rounded-full bg-zinc-100 pr-3 pl-2 font-medium text-xs outline-none transition-[background-color,opacity] duration-150 ease-out after:absolute after:-inset-2 hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:bg-zinc-900 dark:hover:bg-zinc-800",
        hidden && "invisible opacity-0"
      )}
      onClick={onClick}
      type="button"
    >
      <ChevronLeft aria-hidden className="size-3.5" />
      {to}
    </button>
  );
}

/** Press a bar and it opens into the bars it is made of. */
export default function DrilldownChart({
  title = "Sales",
  root = "2026",
  data = DEMO_DATA,
  levels = DEMO_LEVELS,
  onPathChange,
  format = "currency",
  currency = "USD",
  locale = "en-US",
  className,
  ...props
}: DrilldownChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  // Indexes of the open bars, from the top level down.
  const [path, setPath] = useState<number[]>([]);
  const [active, setActive] = useState<number | null>(null);
  const { t, run, closing } = useZoom(() => setPath((p) => p.slice(0, -1)));

  const depth = path.length;
  const top = depth === 0;
  const parent = barsAt(data, path.slice(0, -1));
  const bars = barsAt(data, path);
  const from = path.at(-1) ?? 0;
  const k = top ? 1 : t;
  const settled = k > 0.97;
  const names = [
    root,
    ...path.map((i, d) => barsAt(data, path.slice(0, d))[i]?.label ?? ""),
  ];
  const opens = bars.some((bar) => bar.children?.length);

  const plot = H - TOP - BOTTOM;
  const floor = TOP + plot;
  const n = Math.max(1, parent.length);
  const slot = width / n;
  const zoom = zoomInto(from, n, width, top ? 0 : k);

  const parentMax = Math.max(...parent.map((b) => b.value), 0) || 1;
  const max = Math.max(...bars.map((b) => b.value), 0) || 1;
  const peak = bars.findIndex((b) => b.value === max);
  const opened = ((parent[from]?.value ?? 0) / parentMax) * plot;
  const m = Math.max(1, bars.length);
  const step = niceStep(max, 3);
  const grid = Array.from(
    { length: Math.floor(max / step) },
    (_, i) => (i + 1) * step
  );
  const ticks = axisTicks(bars, width / m);

  const compact = moneyFormatter(
    format === "currency" ? currency : "",
    locale,
    { notation: "compact" }
  );
  const full = moneyFormatter(format === "currency" ? currency : "", locale, {
    maximumFractionDigits: 0,
  });

  const open = (index: number) => {
    if (settled && bars[index]?.children?.length) {
      const next = [...path, index];
      setActive(null);
      setPath(next);
      onPathChange?.(next);
      run(1, 0);
    }
  };
  const back = () => {
    if (!(top || closing())) {
      setActive(null);
      onPathChange?.(path.slice(0, -1));
      run(0);
    }
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const to = barFor(event.key, active, m);
    if (to !== null) {
      event.preventDefault();
      setActive(to);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      open(active ?? -1);
    } else if (!top && (event.key === "Escape" || event.key === "Backspace")) {
      event.preventDefault();
      back();
    }
  };
  const indexAt = (event: { currentTarget: Element; clientX: number }) => {
    const box = event.currentTarget.getBoundingClientRect();
    return clamp(
      Math.floor(((event.clientX - box.left) / width) * m),
      0,
      m - 1
    );
  };

  const read = active === null ? undefined : bars[active];
  const tip = active ?? peak;

  return (
    <div
      className={cn(
        CARD,
        "[--bar:#a9c6fb] [--deep:#1f5fe0] dark:[--bar:#27457f] dark:[--deep:#6b9bff]",
        className
      )}
      {...props}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className={cn("truncate text-sm", MUTED)}>
            {title}, {names[depth]}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <p className="font-semibold text-3xl tabular-nums tracking-tight">
              {full(read ? read.value : sum(bars.map((b) => b.value)))}
            </p>
            <p className={cn("text-sm", MUTED)}>
              {read ? read.label : "in total"}
            </p>
          </div>
        </div>
        <BackButton
          hidden={top}
          onClick={() => {
            // The button leaves with the last level; focus stays on the chart.
            ref.current?.focus({ preventScroll: true });
            back();
          }}
          to={names[Math.max(0, depth - 1)]}
        />
      </div>

      <div
        aria-label={`${title}, ${names[depth]}. Arrow keys read each bar, Enter opens it, Escape goes back.`}
        aria-valuemax={m}
        aria-valuemin={1}
        aria-valuenow={(active ?? 0) + 1}
        aria-valuetext={
          read ? `${read.label}: ${full(read.value)}` : "No bar selected"
        }
        className={cn(
          "relative mt-5 touch-pan-y rounded-lg",
          settled && opens && "cursor-zoom-in",
          FOCUS
        )}
        onBlur={() => setActive(null)}
        onClick={(event) => open(indexAt(event))}
        onKeyDown={key}
        onPointerLeave={() => setActive(null)}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" && settled) {
            setActive(indexAt(event));
          }
        }}
        ref={ref}
        role="slider"
        style={{ height: H }}
        tabIndex={0}
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0"
          height={H}
          width={width}
        >
          {grid.map((v) => {
            const y = floor - (v / max) * plot;
            return (
              <line
                className="stroke-zinc-100 dark:stroke-zinc-900"
                key={v}
                opacity={smooth((k - 0.3) / 0.7)}
                x1={0}
                x2={width}
                y1={y}
                y2={y}
              />
            );
          })}
          {!top && k < 0.995 && (
            <Leaving
              bars={parent}
              from={from}
              k={k}
              max={parentMax}
              ticks={axisTicks(parent, slot)}
              width={width}
              zoom={zoom}
            />
          )}
          {(top || k > 0.04) && (
            <Arriving
              active={active}
              bars={bars}
              from={from}
              k={k}
              max={max}
              opened={opened}
              slot={top ? width : slot}
              ticks={ticks}
              tip={tip}
              zoom={zoom}
            />
          )}
          <line
            className="stroke-zinc-300 dark:stroke-zinc-700"
            x1={0}
            x2={width}
            y1={floor}
            y2={floor}
          />
          {settled && bars[tip] && (
            <text
              className="fill-zinc-900 font-medium text-xs tabular-nums starting:opacity-0 transition-opacity duration-200 dark:fill-zinc-100"
              key={`${path.join()}-tip`}
              textAnchor="middle"
              x={clamp(((tip + 0.5) / m) * width, 24, width - 24)}
              y={f(floor - (bars[tip].value / max) * plot - 8)}
            >
              {compact(bars[tip].value)}
            </text>
          )}
        </svg>
      </div>
      <p className={cn("mt-3 min-h-5 text-sm", MUTED)}>
        {hintFor(levels[depth], opens)}
      </p>
    </div>
  );
}
