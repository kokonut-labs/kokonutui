"use client";

import { ChevronLeft } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  barPath,
  CARD,
  clamp,
  FOCUS,
  f,
  lerp,
  MUTED,
  seeded,
  sum,
  ticks,
  usd,
  useWidth,
} from "./kit";

const H = 280;
const TOP = 26;
const BOTTOM = 26;
const LEFT = 0;
const FILL = 0.7;
// Spring rate of the zoom, rad/s.
const RATE = 11;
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
const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const LEVEL = [310, 295, 360, 342, 395, 430, 388, 352, 446, 498, 640, 585];

interface Bar {
  label: string;
  /** Printed under the axis; empty where it would crowd. */
  tick: string;
  value: number;
}

// Sales for every hour of the year, added up as you go up a level.
const HOURS: number[][][] = (() => {
  const random = seeded(2026);
  return LENGTHS.map((length, m) =>
    Array.from({ length }, (_, d) => {
      const weekend = (d + m * 2 + 3) % 7 > 4;
      const event = m === 10 && d >= 26 ? 2.6 : 1;
      const base =
        LEVEL[m] * (weekend ? 0.62 : 1.05) * (0.7 + random() * 0.6) * event;
      return Array.from({ length: 24 }, (_unused, h) => {
        const noon = Math.exp(-(((h - 12) / 3.4) ** 2));
        const night = Math.exp(-(((h - 20) / 2.4) ** 2)) * 1.25;
        return base * (0.02 + noon + night) * 0.11 * (0.75 + random() * 0.5);
      });
    })
  );
})();

function barsFor(path: number[]): Bar[] {
  if (path.length === 0) {
    return HOURS.map((days, m) => ({
      label: MONTHS[m],
      tick: MONTHS[m].slice(0, 3),
      value: sum(days.map(sum)),
    }));
  }
  if (path.length === 1) {
    return HOURS[path[0]].map((hours, d) => ({
      label: `${MONTHS[path[0]].slice(0, 3)} ${d + 1}`,
      tick: d === 0 || (d + 1) % 5 === 0 ? `${d + 1}` : "",
      value: sum(hours),
    }));
  }
  return HOURS[path[0]][path[1]].map((value, h) => {
    const twelve = h % 12 || 12;
    const text = `${twelve} ${h < 12 ? "AM" : "PM"}`;
    return { label: text, tick: h % 6 === 0 ? text : "", value };
  });
}

const smooth = (t: number) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

const short = (v: number) => {
  if (v >= 10_000) {
    return `$${Math.round(v / 1000)}K`;
  }
  return v >= 1000 ? `$${(v / 1000).toFixed(1)}K` : `$${Math.round(v)}`;
};

/** Press a bar and it opens into the bars it is made of. */
export default function BarDrill() {
  const [ref, width] = useWidth<HTMLDivElement>();
  // The open path: nothing, a month, or a month and a day.
  const [path, setPath] = useState<number[]>([]);
  const [active, setActive] = useState<number | null>(null);
  // How far the last step of the path has opened, 0 to 1.
  const [t, setT] = useState(1);
  const zoomRun = useRef({ t: 1, v: 0, to: 1, raf: 0, last: 0 });

  useEffect(() => () => cancelAnimationFrame(zoomRun.current.raf), []);

  /** Springs the zoom to open (1) or closed (0); can turn round half way. */
  const run = (to: 0 | 1, start?: number) => {
    const s = zoomRun.current;
    s.to = to;
    if (start !== undefined) {
      s.t = start;
      s.v = 0;
    }
    const finish = () => {
      if (s.to === 0) {
        setPath((p) => p.slice(0, -1));
        s.t = 1;
      }
      setT(1);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      s.t = to;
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
        s.t = s.to;
        s.v = 0;
        s.raf = 0;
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

  const parentPath = path.slice(0, -1);
  const parent = barsFor(parentPath);
  const child = barsFor(path);
  const from = path.at(-1) ?? 0;
  const root = path.length === 0;
  const settled = root || t > 0.97;
  const k = root ? 1 : t;

  const w = width - LEFT;
  const plot = H - TOP - BOTTOM;
  const floor = TOP + plot;
  const n = parent.length;
  const slot = w / n;
  // The window onto the parent's axis, narrowing to the opened slot.
  const span = n ** -k;
  const start = (from * slot * (1 - span)) / (1 - 1 / n);
  const zoom = (x: number) => LEFT + (x - start) / span;

  const parentMax = Math.max(...parent.map((b) => b.value));
  const childMax = Math.max(...child.map((b) => b.value));
  const peak = child.findIndex((b) => b.value === childMax);
  const parentH = (parent[from].value / parentMax) * plot;
  const rise = smooth((k - 0.3) / 0.7);
  const m = child.length;

  const openBar = (index: number) => {
    if (settled && path.length < 2) {
      setActive(null);
      setT(0);
      setPath([...path, index]);
      run(1, 0);
    }
  };
  const back = () => {
    if (!root) {
      setActive(null);
      run(0);
    }
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (by) {
      event.preventDefault();
      setActive((a) => clamp((a ?? (by > 0 ? -1 : m)) + by, 0, m - 1));
    } else if (
      (event.key === "Enter" || event.key === " ") &&
      active !== null
    ) {
      event.preventDefault();
      openBar(active);
    } else if (event.key === "Escape" || event.key === "Backspace") {
      event.preventDefault();
      back();
    }
  };

  const title = [
    "2026",
    path.length > 0 ? MONTHS[path[0]] : "",
    path.length > 1 ? `${MONTHS[path[0]].slice(0, 3)} ${path[1] + 1}` : "",
  ][path.length];
  const read = active === null ? null : child[active];
  const tip = active ?? peak;
  const tipX = LEFT + ((tip + 0.5) / m) * w;

  return (
    <div
      className={cn(
        CARD,
        "[--bar:#a9c6fb] [--deep:#1f5fe0] dark:[--bar:#27457f] dark:[--deep:#6b9bff]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={cn("text-sm", MUTED)}>Sales, {title}</p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="font-semibold text-3xl tabular-nums tracking-tight">
              {usd(read ? read.value : sum(child.map((b) => b.value)))}
            </p>
            <p className={cn("text-sm", MUTED)}>
              {read
                ? `${["in", "on", "at"][path.length]} ${read.label}`
                : "in total"}
            </p>
          </div>
        </div>
        <button
          className={cn(
            "relative flex h-8 items-center gap-1 rounded-full bg-zinc-100 pr-3 pl-2 font-medium text-xs outline-none transition-[background-color,opacity] duration-150 ease-out after:absolute after:-inset-2 hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:bg-zinc-900 dark:hover:bg-zinc-800",
            root && "invisible opacity-0"
          )}
          onClick={back}
          type="button"
        >
          <ChevronLeft aria-hidden className="size-3.5" />
          {path.length === 2 ? MONTHS[path[0]] : "2026"}
        </button>
      </div>

      <div
        aria-label={`Sales, ${title}. Arrow keys read each bar, Enter opens it, Escape goes back.`}
        aria-valuemax={m}
        aria-valuemin={1}
        aria-valuenow={(active ?? 0) + 1}
        aria-valuetext={
          read ? `${read.label}: ${usd(read.value)}` : "No bar selected"
        }
        className={cn(
          "relative mt-5 overflow-hidden rounded-lg",
          settled && path.length < 2 && "cursor-zoom-in",
          FOCUS
        )}
        onBlur={() => setActive(null)}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          openBar(
            clamp(
              Math.floor(((event.clientX - box.left - LEFT) / w) * m),
              0,
              m - 1
            )
          );
        }}
        onKeyDown={key}
        onPointerLeave={() => setActive(null)}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" && settled) {
            const box = event.currentTarget.getBoundingClientRect();
            setActive(
              clamp(
                Math.floor(((event.clientX - box.left - LEFT) / w) * m),
                0,
                m - 1
              )
            );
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
          {ticks(0, childMax, 3)
            .slice(1)
            .map((v) => {
              const y = floor - (v / childMax) * plot;
              return (
                <line
                  className="stroke-zinc-100 dark:stroke-zinc-900"
                  key={v}
                  opacity={rise}
                  x1={0}
                  x2={width}
                  y1={y}
                  y2={y}
                />
              );
            })}
          {/* The level we came from, sliding off to the sides. */}
          {!root &&
            k < 0.995 &&
            parent.map((bar, i) => {
              const h = (bar.value / parentMax) * plot;
              const x0 = zoom(slot * (i + (1 - FILL) / 2));
              const x1 = zoom(slot * (i + 1 - (1 - FILL) / 2));
              if (x1 < -4 || x0 > width + 4 || (i === from && k > 0.04)) {
                return null;
              }
              return (
                <g
                  key={bar.label}
                  opacity={i === from ? 1 : 1 - smooth(k * 1.3)}
                >
                  <path
                    d={barPath(x0, floor - h, x1 - x0, h, 5)}
                    style={{
                      fill:
                        bar.value === parentMax ? "var(--deep)" : "var(--bar)",
                    }}
                  />
                  <text
                    className="fill-zinc-500 text-[11px] dark:fill-zinc-400"
                    textAnchor="middle"
                    x={(x0 + x1) / 2}
                    y={H - 6}
                  >
                    {bar.tick}
                  </text>
                </g>
              );
            })}
          {/* The opened bar, cut into its parts, which then take their height. */}
          {(root || k > 0.04) &&
            // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: one bar, drawn in one place
            child.map((bar, j) => {
              const own = (bar.value / childMax) * plot;
              const h = root ? own : lerp(parentH, own, rise);
              const inset = ((1 - FILL) / 2) * slot;
              const a = root
                ? (w / m) * j
                : zoom(
                    lerp(
                      from * slot + inset + (j / m) * slot * FILL,
                      from * slot + (j / m) * slot,
                      k
                    )
                  );
              const size = root ? w / m : lerp(slot * FILL, slot, k) / m / span;
              const fill = root ? FILL : lerp(1, FILL, smooth(k));
              const bw = size * fill;
              const x = a + (size - bw) / 2;
              return (
                <g key={bar.label}>
                  <path
                    className="transition-[fill] duration-150 ease-out"
                    d={barPath(
                      x,
                      floor - h,
                      bw,
                      h,
                      Math.min(5, bw / 3) * (root ? 1 : k)
                    )}
                    style={{
                      fill:
                        j === active || (j === peak && active === null)
                          ? "var(--deep)"
                          : "var(--bar)",
                    }}
                  />
                  <text
                    className={cn(
                      "text-[11px] tabular-nums",
                      j === active
                        ? "fill-zinc-900 dark:fill-zinc-100"
                        : "fill-zinc-500 dark:fill-zinc-400"
                    )}
                    opacity={root ? 1 : smooth((k - 0.5) * 2)}
                    textAnchor={m > 12 && j === 0 ? "start" : "middle"}
                    x={m > 12 && j === 0 ? 1 : x + bw / 2}
                    y={H - 6}
                  >
                    {width < 380 && m === 12 ? bar.tick.slice(0, 1) : bar.tick}
                  </text>
                </g>
              );
            })}
          <line
            className="stroke-zinc-300 dark:stroke-zinc-700"
            x1={0}
            x2={width}
            y1={floor}
            y2={floor}
          />
          {settled && (
            <text
              className="fill-zinc-900 font-medium text-xs tabular-nums starting:opacity-0 transition-opacity duration-200 dark:fill-zinc-100"
              key={`${path.join()}-tip`}
              textAnchor="middle"
              x={clamp(tipX, 24, width - 24)}
              y={f(floor - (child[tip].value / childMax) * plot - 8)}
            >
              {short(child[tip].value)}
            </text>
          )}
        </svg>
      </div>
      <p className={cn("mt-3 text-sm", MUTED)}>
        {
          [
            "Press a month to see its days.",
            "Press a day to see its hours.",
            "Hour by hour. Go back to see the month.",
          ][path.length]
        }
      </p>
    </div>
  );
}
