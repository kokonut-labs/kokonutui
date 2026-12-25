"use client";

// Shared by the chart prototypes only. The version that ships inlines what it
// needs, so each component stays one file.

import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export const CARD =
  "w-full select-none rounded-3xl border border-zinc-200 bg-white p-5 text-zinc-900 sm:p-6 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100";
export const MUTED = "text-zinc-500 dark:text-zinc-400";
export const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-4 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-950";

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const sum = (values: number[]) => values.reduce((s, v) => s + v, 0);
export const f = (v: number) => v.toFixed(2);

const useIsoLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Width of an element in pixels, so strokes and type never stretch. */
export function useWidth<T extends HTMLElement>(
  initial = 560
): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(initial);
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

const reduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
export function useSprings(target: number[], options: SpringOptions = {}) {
  const { rate = 18, damping = 1, instant = false, delay } = options;
  const [shown, setShown] = useState(target);
  const sim = useRef({
    x: target,
    v: target.map(() => 0),
    wait: target.map(() => 0),
    raf: 0,
    last: 0,
  });
  const goal = useRef(target);
  const delayRef = useRef(delay);
  delayRef.current = delay;
  const key = target.map((v) => v.toFixed(4)).join();

  useIsoLayoutEffect(() => {
    const s = sim.current;
    goal.current = target;
    const fresh = s.x.length !== target.length;
    if (instant || fresh || reduced()) {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.x = target;
      s.v = target.map(() => 0);
      s.wait = target.map(() => 0);
      setShown(target);
      return;
    }
    s.wait = target.map((_, i) => delayRef.current?.(i) ?? 0);
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: one integration step, kept in one loop
    const tick = (now: number) => {
      const dt = s.last ? Math.min((now - s.last) / 1000, 1 / 30) : 1 / 60;
      s.last = now;
      const steps = Math.max(1, Math.ceil(dt * 240));
      const h = dt / steps;
      let busy = false;
      const x = s.x.slice();
      for (let i = 0; i < x.length; i++) {
        if (s.wait[i] > 0) {
          s.wait[i] -= dt;
          busy = true;
          continue;
        }
        const to = goal.current[i];
        const scale = Math.max(1, Math.abs(to));
        for (let k = 0; k < steps; k++) {
          const a = -rate * rate * (x[i] - to) - 2 * damping * rate * s.v[i];
          s.v[i] += a * h;
          x[i] += s.v[i] * h;
        }
        if (
          Math.abs(x[i] - to) < 0.0005 * scale &&
          Math.abs(s.v[i]) < 0.005 * scale
        ) {
          x[i] = to;
          s.v[i] = 0;
        } else {
          busy = true;
        }
      }
      s.x = x;
      setShown(x);
      if (busy) {
        s.raf = requestAnimationFrame(tick);
      } else {
        s.raf = 0;
        s.last = 0;
      }
    };
    if (!s.raf) {
      s.last = 0;
      s.raf = requestAnimationFrame(tick);
    }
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

/** Monotone cubic path: smooth, and it never overshoots the data. */
export function smoothPath(pts: [number, number][]) {
  const n = pts.length;
  if (n === 0) {
    return "";
  }
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  if (n < 3) {
    return n === 2 ? `${d}L${f(pts[1][0])} ${f(pts[1][1])}` : d;
  }
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    slope.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0] || 1));
  }
  const m = pts.map((_, i) => {
    if (i === 0) {
      return slope[0];
    }
    if (i === n - 1) {
      return slope[n - 2];
    }
    const a = slope[i - 1];
    const b = slope[i];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  for (let i = 0; i < n - 1; i++) {
    const dx = (pts[i + 1][0] - pts[i][0]) / 3;
    d += `C${f(pts[i][0] + dx)} ${f(pts[i][1] + m[i] * dx)} ${f(pts[i + 1][0] - dx)} ${f(pts[i + 1][1] - m[i + 1] * dx)} ${f(pts[i + 1][0])} ${f(pts[i + 1][1])}`;
  }
  return d;
}

/** Bar with a rounded data end and a square foot. */
export function barPath(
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

const GROUP = /\B(?=(\d{3})+(?!\d))/g;
/** 12840 -> 12,840. By hand, so server and browser print the same text. */
export const comma = (v: number) =>
  Math.round(v).toString().replace(GROUP, ",");
export const usd = (v: number) => `${v < 0 ? "−" : ""}$${comma(Math.abs(v))}`;
export const signed = (v: number, digits = 1) =>
  `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(digits)}%`;

/** Round gridline values covering lo..hi. */
export function ticks(lo: number, hi: number, count = 4) {
  const span = hi - lo || 1;
  const raw = span / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step =
    [1, 2, 2.5, 5, 10].map((k) => k * pow).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) {
    out.push(Number(v.toFixed(6)));
  }
  return out;
}

/** Seeded, so server and browser draw the same demo. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647;
  };
}

/** Pushes labels apart so none sit closer than `gap`, staying in lo..hi. */
export function spread(ys: number[], gap: number, lo: number, hi: number) {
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

/** Segmented control: one pill slides between equal cells. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const index = options.indexOf(value);
  return (
    <fieldset
      aria-label={label}
      className={cn(
        "relative grid shrink-0 auto-cols-fr grid-flow-col rounded-full bg-zinc-100 p-0.5 text-xs dark:bg-zinc-900",
        className
      )}
    >
      <span
        aria-hidden
        className="absolute inset-y-0.5 left-0.5 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:bg-zinc-700"
        style={{
          width: `calc((100% - 4px) / ${options.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((option) => (
        <button
          aria-pressed={option === value}
          className={cn(
            "relative rounded-full px-3 py-1.5 font-medium outline-none transition-colors duration-150 ease-out after:absolute after:inset-x-0 after:-inset-y-2 focus-visible:ring-2 focus-visible:ring-zinc-400",
            option === value
              ? "text-zinc-900 dark:text-zinc-50"
              : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          )}
          key={option}
          onClick={() => onChange(option)}
          type="button"
        >
          {option}
        </button>
      ))}
    </fieldset>
  );
}

/** Keeps the latest callback without re-subscribing listeners. */
export function useLatest<A extends unknown[], R>(fn: (...args: A) => R) {
  const ref = useRef(fn);
  ref.current = fn;
  return useCallback((...args: A) => ref.current(...args), []);
}
