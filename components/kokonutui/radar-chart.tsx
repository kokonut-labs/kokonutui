"use client";

/**
 * @author: @dorianbaffier
 * @description: Radar Chart
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const H = 348;
const MAX_R = 128;
// Space between the outer ring and the names.
const LABEL_GAP = 16;

export interface RadarChartItem {
  name: string;
  /** One score per axis. */
  scores: number[];
}

export interface RadarChartProps
  extends Omit<ComponentProps<"div">, "children" | "title" | "defaultValue"> {
  title?: string;
  /** What is scored, clockwise from the top. Reads best with 5 to 8. */
  axes?: string[];
  items?: RadarChartItem[];
  /** The score at the outer ring. */
  max?: number;
  /** Indexes of the two items on the chart. */
  value?: [number, number];
  defaultValue?: [number, number];
  onValueChange?: (pair: [number, number]) => void;
  /** Colours of the two shapes. Any CSS colour works. */
  colors?: [string, string];
}

const CARD =
  "w-full select-none rounded-3xl border border-zinc-200 bg-white p-5 text-zinc-900 sm:p-6 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100";
const MUTED = "text-zinc-500 dark:text-zinc-400";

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

/** A point on spoke `i` of `n`, the first one straight up. */
function spoke(i: number, n: number, r: number): [number, number] {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

const polygon = (points: [number, number][]) =>
  `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}Z`;

const DEMO_AXES = [
  "Food",
  "Safety",
  "Transit",
  "Nightlife",
  "Internet",
  "Low cost",
];
const DEMO_ITEMS: RadarChartItem[] = [
  { name: "Seoul", scores: [90, 92, 96, 88, 97, 48] },
  { name: "Bangkok", scores: [96, 66, 60, 84, 76, 86] },
  { name: "Lisbon", scores: [82, 86, 70, 78, 80, 58] },
  { name: "Berlin", scores: [72, 78, 86, 95, 72, 54] },
  { name: "Tokyo", scores: [98, 96, 98, 80, 88, 40] },
];
const DEMO_COLORS: [string, string] = ["var(--rc-a)", "var(--rc-b)"];

function verdict(a: RadarChartItem, b: RadarChartItem, n: number) {
  const ahead = a.scores.filter((s, i) => s > b.scores[i]).length;
  const behind = a.scores.filter((s, i) => s < b.scores[i]).length;
  if (ahead === behind) {
    return "Too close to call";
  }
  return ahead > behind
    ? `${a.name} leads on ${ahead} of ${n}`
    : `${b.name} leads on ${behind} of ${n}`;
}

/** One axis name with both scores under it, the better one darker. */
function AxisLabel({
  name,
  scores,
  at: [x, y],
  colors,
  digits,
  onHover,
}: {
  name: string;
  scores: [number, number];
  at: [number, number];
  colors: [string, string];
  digits: number;
  onHover: (on: boolean) => void;
}) {
  const step = 15 + digits * 6.6;
  const block = step * 2 - 6;
  let anchor: "start" | "middle" | "end" = "middle";
  if (Math.abs(x) > 12) {
    anchor = x > 0 ? "start" : "end";
  }
  const left = x - { start: 0, middle: block / 2, end: block }[anchor];
  // Names above the chart sit on their scores rather than the other way round.
  const top = anchor === "middle" && y < 0 ? y - 16 : y - 2;
  return (
    <g
      onPointerEnter={() => onHover(true)}
      onPointerLeave={() => onHover(false)}
    >
      <rect
        fill="transparent"
        height={44}
        width={block + 28}
        x={left - 14}
        y={top - 16}
      />
      <text
        className="fill-zinc-500 text-xs dark:fill-zinc-400"
        textAnchor={anchor}
        x={x}
        y={top}
      >
        {name}
      </text>
      {scores.map((score, side) => (
        <g
          key={side ? "b" : "a"}
          transform={`translate(${left + side * step} ${top + 16})`}
        >
          <circle cx={3} cy={-4} r={3} style={{ fill: colors[side] }} />
          <text
            className={cn(
              "font-medium text-xs tabular-nums",
              score >= scores[1 - side]
                ? "fill-zinc-900 dark:fill-zinc-100"
                : "fill-zinc-500 dark:fill-zinc-500"
            )}
            x={9}
          >
            {score}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Two shapes over each other: what they share, and who sticks out where. */
export default function RadarChart({
  title = "Where to live next",
  axes = DEMO_AXES,
  items = DEMO_ITEMS,
  max = 100,
  value,
  defaultValue = [0, 1],
  onValueChange,
  colors = DEMO_COLORS,
  className,
  ...props
}: RadarChartProps) {
  const uid = useId();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [inner, setInner] = useState(defaultValue);
  const pair = value ?? inner;
  // Which slot the next pick replaces.
  const [turn, setTurn] = useState(1);
  const [axis, setAxis] = useState<number | null>(null);

  const n = axes.length;
  const a = items[pair[0]] ?? items[0];
  const b = items[pair[1]] ?? a;
  const digits = String(Math.round(max)).length;
  const widest = Math.max(
    ...axes.map((name) => name.length * 6.3),
    24 + digits * 13.2
  );
  const reach = Math.max(...axes.map((_, i) => Math.abs(spoke(i, n, 1)[0])));
  const radius = Math.max(
    48,
    Math.min(MAX_R, (width / 2 - widest) / reach - LABEL_GAP)
  );

  const height = H - (MAX_R - radius) * 2;

  // Loose springs, each spoke a beat after the last, so the shape wobbles in.
  const shown = useSprings([...a.scores, ...b.scores], {
    rate: 17,
    damping: 0.52,
    delay: (i) => (i % n) * 0.022,
  });
  const point = (k: number) =>
    spoke(k % n, n, (Math.max(0, shown[k] ?? 0) / max) * radius);
  const shapes = [0, n].map((from) =>
    polygon(axes.map((_, i) => point(from + i)))
  );

  // The two slots take turns, so an item keeps its colour while it stays.
  const choose = (index: number) => {
    if (!pair.includes(index)) {
      const next: [number, number] = turn ? [pair[0], index] : [index, pair[1]];
      setInner(next);
      setTurn(1 - turn);
      onValueChange?.(next);
    }
  };

  return (
    <div
      className={cn(
        CARD,
        "[--rc-a:#f0532d] [--rc-b:#0f9d94] dark:[--rc-a:#ff7350] dark:[--rc-b:#2ccabf]",
        className
      )}
      {...props}
    >
      <p className={cn("text-sm", MUTED)}>{title}</p>
      <p
        aria-live="polite"
        className="mt-1 font-semibold text-2xl tracking-tight"
      >
        {verdict(a, b, n)}
      </p>

      <div className="relative mt-2" ref={ref} style={{ height }}>
        <svg
          aria-label={`${a.name} and ${b.name} compared. ${axes.map((name, i) => `${name}: ${a.scores[i]} to ${b.scores[i]}`).join(", ")}`}
          className="absolute inset-0 overflow-visible"
          height={height}
          role="img"
          width={width}
        >
          <defs>
            <clipPath id={`${uid}b`}>
              <path d={shapes[1]} />
            </clipPath>
          </defs>
          <g transform={`translate(${width / 2} ${height / 2 + 2})`}>
            {[1, 0.75, 0.5, 0.25].map((k, i) => (
              <path
                className={cn(
                  "stroke-zinc-200 dark:stroke-zinc-800",
                  i % 2
                    ? "fill-white dark:fill-zinc-950"
                    : "fill-zinc-50 dark:fill-zinc-900/60"
                )}
                d={polygon(axes.map((_, j) => spoke(j, n, radius * k)))}
                key={k}
              />
            ))}
            {axes.map((name, i) => {
              const [x, y] = spoke(i, n, radius);
              return (
                <line
                  className={cn(
                    "transition-[stroke] duration-150",
                    axis === i
                      ? "stroke-zinc-400 dark:stroke-zinc-500"
                      : "stroke-zinc-200 dark:stroke-zinc-800"
                  )}
                  key={name}
                  x1={0}
                  x2={x}
                  y1={0}
                  y2={y}
                />
              );
            })}
            {shapes.map((d, side) => (
              <path
                d={d}
                fillOpacity={0.2}
                key={side ? "b" : "a"}
                style={{ fill: colors[side] }}
              />
            ))}
            {/* Ground both share reads as neutral. */}
            <path
              className="fill-zinc-100 dark:fill-zinc-800"
              clipPath={`url(#${uid}b)`}
              d={shapes[0]}
              fillOpacity={0.85}
            />
            {shapes.map((d, side) => (
              <path
                d={d}
                fill="none"
                key={side ? "b" : "a"}
                strokeLinejoin="round"
                strokeWidth={2}
                style={{ stroke: colors[side] }}
              />
            ))}
            {shown.map((_, k) => {
              const [x, y] = point(k);
              const side = k < n ? 0 : 1;
              return (
                <circle
                  className="stroke-white transition-[r] duration-150 ease-out dark:stroke-zinc-950"
                  cx={x}
                  cy={y}
                  key={`${side}${axes[k % n]}`}
                  r={axis === k % n ? 6 : 4}
                  strokeWidth={2}
                  style={{ fill: colors[side] }}
                />
              );
            })}
            {axes.map((name, i) => (
              <AxisLabel
                at={spoke(i, n, radius + LABEL_GAP)}
                colors={colors}
                digits={digits}
                key={name}
                name={name}
                onHover={(on) => setAxis(on ? i : null)}
                scores={[a.scores[i], b.scores[i]]}
              />
            ))}
          </g>
        </svg>
      </div>

      <fieldset
        aria-label="Pick two to compare"
        className="mt-3 flex flex-wrap justify-center gap-2"
      >
        {items.map((item, i) => {
          const slot = pair.indexOf(i);
          return (
            <button
              aria-pressed={slot !== -1}
              className={cn(
                "relative flex h-9 items-center gap-2 rounded-full border px-3.5 font-medium text-sm outline-none transition-colors duration-150 ease-out after:absolute after:-inset-1 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950",
                slot === -1
                  ? "border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  : "border-zinc-900 dark:border-zinc-100"
              )}
              key={item.name}
              onClick={() => choose(i)}
              type="button"
            >
              {slot !== -1 && (
                <span
                  aria-hidden
                  className="size-2 rounded-full"
                  style={{ background: colors[slot] }}
                />
              )}
              {item.name}
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}
