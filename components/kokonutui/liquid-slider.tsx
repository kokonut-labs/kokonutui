"use client";

/**
 * @author: @dorianbaffier
 * @description: Liquid Slider
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const WIDTH = 280;
const HEIGHT = 360;

export type LiquidLook = "glass" | "battery" | "tank";

/**
 * Every look is a cylinder seen from a little above: its rim and floor are
 * ellipses `ry` tall, its walls run from `left` to `right`.
 */
interface Shape {
  left: number;
  right: number;
  ry: number;
  rimY: number;
  floorY: number;
  /** Where the surface sits when it's full. */
  fullY: number;
  body: string;
  surface: string;
}

const SHAPES: Record<LiquidLook, Shape> = {
  glass: {
    left: 84,
    right: 196,
    ry: 9,
    rimY: 104,
    floorY: 312,
    fullY: 120,
    body: "fill-sky-500",
    surface: "fill-sky-300 dark:fill-sky-400",
  },
  battery: {
    left: 92,
    right: 188,
    ry: 8,
    rimY: 122,
    floorY: 312,
    fullY: 130,
    body: "fill-emerald-500",
    surface: "fill-emerald-300 dark:fill-emerald-400",
  },
  tank: {
    left: 34,
    right: 222,
    ry: 14,
    rimY: 146,
    floorY: 308,
    fullY: 162,
    body: "fill-cyan-700 dark:fill-cyan-600",
    surface: "fill-cyan-500 dark:fill-cyan-400",
  },
};
const LOW_BODY = "fill-rose-500";
const LOW_SURFACE = "fill-rose-300 dark:fill-rose-400";
/** Share of a battery under which it turns red. */
const LOW_CHARGE = 0.2;

// The surface is a row of columns that each bob up and down and pull on
// their neighbours: a 1D wave. Heights in px, time in seconds.
const COLUMNS = 34;
const STEP = 1 / 120;
const SPREAD = 2600;
const TENSION = 30;
const DAMPING = 2.4;
// Neighbouring columns drag on each other's speed, which smooths out
// the short, jagged ripples and leaves the long sloshes.
const VISCOSITY = 22;
const MAX_WAVE = 16;
// While dragging, the surface under the finger is pulled towards it this
// hard, and the finger's sideways speed piles the liquid up ahead of it.
const GRAB = 900;
const GRAB_REACH = 2.6;
const GRAB_MAX = 14;
const STIR = 0.55;
// The level chases its target on a spring: fast, but not instant, so a quick
// drag leaves the liquid behind the finger for a moment.
const LEVEL_STIFFNESS = 220;
const LEVEL_DAMPING = 26;
const MAX_BUBBLES = 14;
const REST_EPSILON = 0.02;

interface Bubble {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function haptic() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    navigator.vibrate(4);
  }
}

const rounded = (n: number) => Math.round(n * 100) / 100;

/** Where column i is across a shape. Rounded, so server and browser agree. */
function columnX({ left, right }: Shape, i: number) {
  return rounded(left + (i / (COLUMNS - 1)) * (right - left));
}

/** How far the surface ellipse reaches in front of its centre line there. */
function depthAt({ ry }: Shape, i: number) {
  const u = (i / (COLUMNS - 1)) * 2 - 1;
  return rounded(ry * Math.sqrt(Math.max(0, 1 - u * u)));
}

function levelToY({ floorY, fullY }: Shape, level: number) {
  return floorY - level * (floorY - fullY);
}

function f(n: number) {
  return n.toFixed(2);
}

/** The top of the liquid: from the back edge across, then the front back. */
function surfacePath(shape: Shape, levelY: number, heights: Float64Array) {
  let d = "";
  for (let i = 0; i < COLUMNS; i++) {
    const y = Math.min(levelY + heights[i] - depthAt(shape, i), shape.floorY);
    d += `${i === 0 ? "M" : "L"}${f(columnX(shape, i))} ${f(y)}`;
  }
  for (let i = COLUMNS - 1; i >= 0; i--) {
    const y = Math.min(
      levelY + heights[i] + depthAt(shape, i),
      shape.floorY + depthAt(shape, i)
    );
    d += `L${f(columnX(shape, i))} ${f(y)}`;
  }
  return `${d}Z`;
}

/** The body: the front edge of the surface, down the wall, along the floor. */
function bodyPath(shape: Shape, levelY: number, heights: Float64Array) {
  let d = "";
  for (let i = 0; i < COLUMNS; i++) {
    const y = Math.min(
      levelY + heights[i] + depthAt(shape, i),
      shape.floorY + depthAt(shape, i)
    );
    d += `${i === 0 ? "M" : "L"}${f(columnX(shape, i))} ${f(y)}`;
  }
  d += `L${shape.right} ${shape.floorY} A${(shape.right - shape.left) / 2} ${shape.ry} 0 0 1 ${shape.left} ${shape.floorY}Z`;
  return d;
}

/** A thin line along the front lip, where light catches the surface. */
function lipPath(shape: Shape, levelY: number, heights: Float64Array) {
  let d = "";
  for (let i = 1; i < COLUMNS - 1; i++) {
    const y = Math.min(
      levelY + heights[i] + depthAt(shape, i),
      shape.floorY + depthAt(shape, i)
    );
    d += `${i === 1 ? "M" : "L"}${f(columnX(shape, i))} ${f(y)}`;
  }
  return d;
}

/** Surface height (px from the level) at an x, between two columns. */
function heightAt({ left, right }: Shape, heights: Float64Array, x: number) {
  const t = clamp((x - left) / (right - left), 0, 1) * (COLUMNS - 1);
  const i = Math.floor(t);
  const j = Math.min(i + 1, COLUMNS - 1);
  return heights[i] + (heights[j] - heights[i]) * (t - i);
}

/** The lid and the terminal on top of a battery. */
function BatteryCap({ shape }: { shape: Shape }) {
  const { left, right, rimY, ry } = shape;
  const cx = (left + right) / 2;
  const line = "stroke-zinc-300 dark:stroke-zinc-600";
  const fill = "fill-zinc-100 dark:fill-zinc-800";
  return (
    <g strokeWidth={1.5}>
      <ellipse
        className={cn(line, fill)}
        cx={cx}
        cy={rimY}
        rx={(right - left) / 2}
        ry={ry}
      />
      <path
        className={cn(line, fill)}
        d={`M${cx - 17} ${rimY - 11} v10 a17 3.5 0 0 0 34 0 v-10`}
      />
      <ellipse
        className={cn(line, "fill-white dark:fill-zinc-700")}
        cx={cx}
        cy={rimY - 11}
        rx={17}
        ry={3.5}
      />
    </g>
  );
}

/** Two hoops around the front of a tank. */
function TankHoops({ shape }: { shape: Shape }) {
  const { left, right, rimY, floorY, ry } = shape;
  return [0.24, 0.8].map((at) => {
    const y = Math.round(rimY + at * (floorY - rimY));
    return (
      <path
        className="fill-none stroke-black/15 dark:stroke-white/20"
        d={`M${left} ${y} A${(right - left) / 2} ${ry} 0 0 0 ${right} ${y}`}
        key={at}
        strokeWidth={5}
      />
    );
  });
}

const FLAT = new Float64Array(COLUMNS);

export interface LiquidSliderProps
  extends Omit<
    ComponentProps<"div">,
    "children" | "onBlur" | "onKeyDown" | "defaultValue"
  > {
  /** What holds the liquid. A battery turns red under 20%. */
  look?: LiquidLook;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Shown after the number. */
  unit?: string;
  label?: string;
  /** Formats the readout and `aria-valuetext`. */
  formatValue?: (value: number) => string;
  className?: string;
}

const defaultFormat = (value: number) => value.toLocaleString("en-US");

export default function LiquidSlider({
  look = "glass",
  value: valueProp,
  defaultValue = 1250,
  onValueChange,
  min = 0,
  max = 2000,
  step = 50,
  unit = "ml",
  label = "Water today",
  formatValue = defaultFormat,
  className,
  style,
  ...props
}: LiquidSliderProps) {
  const [internal, setInternal] = useState(defaultValue);
  const value = clamp(valueProp ?? internal, min, max);
  const [dragging, setDragging] = useState(false);
  // Dragging focuses the slider too, but only the keyboard needs the ring.
  const [byPointer, setByPointer] = useState(false);
  const shape = SHAPES[look];
  const centre = (shape.left + shape.right) / 2;
  const radius = (shape.right - shape.left) / 2;
  const labelId = useId();

  const surfaceRef = useRef<SVGPathElement>(null);
  const bodyRef = useRef<SVGPathElement>(null);
  const lipRef = useRef<SVGPathElement>(null);
  const bubblesRef = useRef<(SVGCircleElement | null)[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);

  const fraction = (max - min > 0 ? (value - min) / (max - min) : 0) || 0;
  const initialY = levelToY(shape, fraction);

  const sim = useRef({
    heights: new Float64Array(COLUMNS),
    speeds: new Float64Array(COLUMNS),
    accels: new Float64Array(COLUMNS),
    level: fraction,
    levelSpeed: 0,
    target: fraction,
    bubbles: [] as Bubble[],
    raf: 0,
    last: 0,
    carry: 0,
    // Pointer, while held: where it is, in drawing units, and its sideways
    // speed.
    held: false,
    pointerId: -1,
    px: 0,
    py: 0,
    pvx: 0,
    lastPx: 0,
    lastT: 0,
    reduceMotion: false,
    seed: 1,
  });

  // Handlers outlive the render they came from; read the props here.
  const latest = useRef({ value, min, max, step, onValueChange, shape });
  latest.current = { value, min, max, step, onValueChange, shape };

  const commit = useCallback(
    (next: number) => {
      const { min: lo, max: hi, step: inc } = latest.current;
      const snapped = clamp(
        Number((Math.round((next - lo) / inc) * inc + lo).toFixed(10)),
        lo,
        hi
      );
      if (snapped === latest.current.value) {
        return;
      }
      // A light tick each time the level crosses a quarter.
      const quarter = (hi - lo) / 4;
      if (
        Math.floor((snapped - lo) / quarter) !==
        Math.floor((latest.current.value - lo) / quarter)
      ) {
        haptic();
      }
      latest.current.value = snapped;
      if (valueProp === undefined) {
        setInternal(snapped);
      }
      latest.current.onValueChange?.(snapped);
    },
    [valueProp]
  );

  const random = useCallback(() => {
    // Deterministic, so bubbles never depend on Math.random during render.
    const s = sim.current;
    s.seed = (s.seed * 16_807) % 2_147_483_647;
    return s.seed / 2_147_483_647;
  }, []);

  const draw = useCallback(() => {
    const s = sim.current;
    const { shape: at } = latest.current;
    const y = levelToY(at, s.level);
    surfaceRef.current?.setAttribute("d", surfacePath(at, y, s.heights));
    bodyRef.current?.setAttribute("d", bodyPath(at, y, s.heights));
    lipRef.current?.setAttribute("d", lipPath(at, y, s.heights));
    for (let i = 0; i < MAX_BUBBLES; i++) {
      const el = bubblesRef.current[i];
      const b = s.bubbles[i];
      if (!el) {
        continue;
      }
      if (b) {
        const wobble = Math.sin(b.phase) * 1.6;
        el.setAttribute("cx", f(b.x + wobble));
        el.setAttribute("cy", f(b.y));
        el.setAttribute("r", f(b.r));
        el.style.opacity = "1";
      } else {
        el.style.opacity = "0";
      }
    }
  }, []);

  // The level rides a spring towards its target. When it rises fast, the
  // pour drags bubbles in from the floor.
  const stepLevel = useCallback(() => {
    const s = sim.current;
    const force =
      (s.target - s.level) * LEVEL_STIFFNESS - s.levelSpeed * LEVEL_DAMPING;
    s.levelSpeed += force * STEP;
    s.level += s.levelSpeed * STEP;
    if (
      s.levelSpeed > 0.5 &&
      s.bubbles.length < MAX_BUBBLES &&
      random() < s.levelSpeed * 0.05
    ) {
      const { left, right, floorY } = latest.current.shape;
      s.bubbles.push({
        x: left + 10 + random() * (right - left - 20),
        y: floorY + 2,
        r: 1.2 + random() * 2,
        speed: 40 + random() * 50,
        phase: random() * Math.PI * 2,
      });
    }
  }, [random]);

  // One step of the wave: each column accelerates towards its neighbours'
  // average and back to rest, then the volume is re-levelled so the waves
  // only move liquid around.
  const stepWaves = useCallback(() => {
    const s = sim.current;
    const { heights: h, speeds: v, accels: a } = s;
    const { shape: at } = latest.current;
    const levelY = levelToY(at, s.level);
    const gap = (at.right - at.left) / COLUMNS;
    let mean = 0;
    for (let i = 0; i < COLUMNS; i++) {
      const l = i === 0 ? 0 : i - 1;
      const r = i === COLUMNS - 1 ? i : i + 1;
      let accel =
        SPREAD * (h[l] + h[r] - 2 * h[i]) +
        VISCOSITY * (v[l] + v[r] - 2 * v[i]) -
        TENSION * h[i] -
        DAMPING * v[i];
      if (s.held) {
        const reach = (columnX(at, i) - s.px) / gap;
        const weight = Math.exp(-(reach * reach) / (GRAB_REACH * GRAB_REACH));
        const pull = clamp(s.py - (levelY + h[i]), -GRAB_MAX, GRAB_MAX);
        accel += GRAB * pull * weight * 0.05;
        accel -= STIR * s.pvx * ((i - (COLUMNS - 1) / 2) / COLUMNS) * 60;
      }
      a[i] = accel;
    }
    for (let i = 0; i < COLUMNS; i++) {
      v[i] += a[i] * STEP;
      h[i] = clamp(h[i] + v[i] * STEP, -MAX_WAVE, MAX_WAVE);
      mean += h[i];
    }
    mean /= COLUMNS;
    let energy = 0;
    for (let i = 0; i < COLUMNS; i++) {
      h[i] -= mean;
      energy += Math.abs(h[i]) + Math.abs(v[i]) * STEP;
    }
    return energy / COLUMNS;
  }, []);

  // Bubbles rise with a wobble and pop at the surface, leaving a ripple.
  const stepBubbles = useCallback(() => {
    const s = sim.current;
    const { shape: at } = latest.current;
    const levelY = levelToY(at, s.level);
    for (let i = s.bubbles.length - 1; i >= 0; i--) {
      const b = s.bubbles[i];
      b.y -= b.speed * STEP;
      b.phase += STEP * 9;
      if (b.y <= levelY + heightAt(at, s.heights, b.x) + 1) {
        const col = Math.round(
          ((b.x - at.left) / (at.right - at.left)) * (COLUMNS - 1)
        );
        s.speeds[clamp(col, 0, COLUMNS - 1)] -= 30 * b.r;
        s.bubbles.splice(i, 1);
      }
    }
  }, []);

  const tick = useCallback(
    (now: number) => {
      const s = sim.current;
      s.raf = 0;
      const elapsed = s.last ? Math.min((now - s.last) / 1000, 0.05) : STEP;
      s.last = now;
      s.carry += elapsed;
      // On a fast screen some frames come before the next step is due.
      let energy = Number.POSITIVE_INFINITY;
      while (s.carry >= STEP) {
        stepLevel();
        energy = stepWaves();
        stepBubbles();
        s.carry -= STEP;
      }
      // The sideways speed fades when the pointer stops moving.
      s.pvx *= 0.85;
      draw();
      const settled =
        !s.held &&
        energy < REST_EPSILON &&
        Math.abs(s.target - s.level) < 0.0005 &&
        Math.abs(s.levelSpeed) < 0.001 &&
        s.bubbles.length === 0;
      if (settled) {
        s.level = s.target;
        s.heights.fill(0);
        s.speeds.fill(0);
        s.last = 0;
        draw();
        return;
      }
      s.raf = requestAnimationFrame(tick);
    },
    [draw, stepBubbles, stepLevel, stepWaves]
  );

  const wake = useCallback(() => {
    const s = sim.current;
    if (s.reduceMotion) {
      s.level = s.target;
      s.levelSpeed = 0;
      s.heights.fill(0);
      s.speeds.fill(0);
      s.bubbles.length = 0;
      draw();
      return;
    }
    if (!s.raf) {
      s.raf = requestAnimationFrame(tick);
    }
  }, [draw, tick]);

  useEffect(() => {
    const s = sim.current;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    s.reduceMotion = query.matches;
    const onChange = () => {
      s.reduceMotion = query.matches;
    };
    query.addEventListener("change", onChange);
    // Pause while the tab is hidden; the loop picks up again on return.
    const onVisibility = () => {
      if (document.hidden && s.raf) {
        cancelAnimationFrame(s.raf);
        s.raf = 0;
        s.last = 0;
      } else if (!document.hidden) {
        wake();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      query.removeEventListener("change", onChange);
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [wake]);

  // A value set from outside (a controlled prop, or a keypress) moves the
  // target; the liquid follows on its own.
  useEffect(() => {
    const s = sim.current;
    // `dragging` too: letting go re-reads a value the parent capped.
    if (s.held || dragging) {
      return;
    }
    if (Math.abs(s.target - fraction) > 1e-6) {
      s.target = fraction;
      wake();
    }
  }, [fraction, dragging, wake]);

  const localPoint = (event: PointerEvent) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) {
      return { x: 0, y: 0 };
    }
    return {
      x: ((event.clientX - rect.left) / rect.width) * WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
    };
  };

  const follow = (event: PointerEvent) => {
    const s = sim.current;
    const point = localPoint(event);
    const now = event.timeStamp;
    if (s.lastT && now > s.lastT) {
      const vx = ((point.x - s.lastPx) / (now - s.lastT)) * 1000;
      s.pvx = s.pvx * 0.6 + clamp(vx, -900, 900) * 0.4;
    }
    s.lastPx = point.x;
    s.lastT = now;
    const { left, right, floorY, fullY } = shape;
    s.px = clamp(point.x, left, right);
    s.py = clamp(point.y, fullY, floorY);
    const raw = clamp((floorY - point.y) / (floorY - fullY), 0, 1);
    s.target = raw;
    const { min: lo, max: hi } = latest.current;
    commit(lo + raw * (hi - lo));
    wake();
  };

  const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    const s = sim.current;
    // A second finger mid-drag is ignored rather than jumping the level.
    if (s.held) {
      return;
    }
    event.preventDefault();
    setByPointer(true);
    // Focus without scrolling, so the keyboard picks up where the hand left.
    (event.currentTarget.parentElement as HTMLElement | null)?.focus({
      preventScroll: true,
    });
    event.currentTarget.setPointerCapture(event.pointerId);
    s.held = true;
    s.pointerId = event.pointerId;
    s.lastT = 0;
    s.pvx = 0;
    setDragging(true);
    follow(event);
  };

  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const s = sim.current;
    if (s.held && s.pointerId === event.pointerId) {
      follow(event);
    }
  };

  const handlePointerUp = (event: PointerEvent<SVGSVGElement>) => {
    const s = sim.current;
    if (!s.held || s.pointerId !== event.pointerId) {
      return;
    }
    s.held = false;
    setDragging(false);
    // Settle on the step the readout shows.
    const { value: v, min: lo, max: hi } = latest.current;
    s.target = hi - lo > 0 ? (v - lo) / (hi - lo) : 0;
    wake();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    setByPointer(false);
    const { min: lo, max: hi, step: inc } = latest.current;
    const big = Math.max(inc, (hi - lo) / 10);
    const moves: Record<string, number> = {
      ArrowUp: value + inc,
      ArrowRight: value + inc,
      ArrowDown: value - inc,
      ArrowLeft: value - inc,
      PageUp: value + big,
      PageDown: value - big,
      Home: lo,
      End: hi,
    };
    const next = Object.hasOwn(moves, event.key) ? moves[event.key] : null;
    if (next === null) {
      return;
    }
    event.preventDefault();
    commit(next);
    // A drop in the middle, so the key gets a ripple too.
    const s = sim.current;
    if (!s.reduceMotion) {
      s.speeds[Math.floor(COLUMNS / 2)] += next > value ? -90 : 90;
      wake();
    }
  };

  const low = look === "battery" && fraction < LOW_CHARGE;
  const { left, right, ry, rimY, floorY } = shape;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const initialSurface = surfacePath(shape, initialY, FLAT);
  const initialBody = bodyPath(shape, initialY, FLAT);
  const initialLip = lipPath(shape, initialY, FLAT);

  return (
    <div
      aria-labelledby={labelId}
      aria-orientation="vertical"
      aria-valuemax={max}
      aria-valuemin={min}
      aria-valuenow={value}
      aria-valuetext={`${formatValue(value)} ${unit}`.trim()}
      role="slider"
      tabIndex={0}
      {...props}
      className={cn(
        "relative select-none overflow-hidden rounded-[28px] bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-16px_rgb(0_0_0/0.14)] outline-none dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
        !byPointer &&
          "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-zinc-500 focus-visible:outline-offset-2",
        className
      )}
      onBlur={() => setByPointer(false)}
      onKeyDown={handleKeyDown}
      style={{ width: WIDTH, height: HEIGHT, ...style }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 p-6">
        <p className="text-sm text-zinc-500" id={labelId}>
          {label}
        </p>
        <p className="mt-0.5 font-medium text-2xl tabular-nums tracking-tight">
          {formatValue(value)}
          <span className="ml-1 text-base text-zinc-500 dark:text-zinc-400">
            {unit}
          </span>
        </p>
      </div>

      <svg
        aria-hidden="true"
        className={cn(
          "absolute inset-0 touch-none",
          dragging ? "cursor-grabbing" : "cursor-grab"
        )}
        height={HEIGHT}
        onLostPointerCapture={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        width={WIDTH}
      >
        <defs>
          <clipPath id={`${labelId}-glass`}>
            <path
              d={`M${left} ${rimY} L${right} ${rimY} L${right} ${floorY} A${radius} ${ry} 0 0 1 ${left} ${floorY} Z`}
            />
          </clipPath>
        </defs>

        {/* The back of the glass. */}
        <path
          className="fill-zinc-50 dark:fill-zinc-800/50"
          d={`M${left} ${rimY} A${radius} ${ry} 0 0 1 ${right} ${rimY} L${right} ${floorY} A${radius} ${ry} 0 0 1 ${left} ${floorY} Z`}
        />
        <path
          className="fill-none stroke-zinc-200 dark:stroke-zinc-700"
          d={`M${left} ${floorY} A${radius} ${ry} 0 0 1 ${right} ${floorY}`}
          strokeWidth={1}
        />

        <g clipPath={`url(#${labelId}-glass)`}>
          <path
            className={cn(
              "transition-[fill] duration-300",
              low ? LOW_BODY : shape.body
            )}
            d={initialBody}
            ref={bodyRef}
          />
          {Array.from({ length: MAX_BUBBLES }, (_, i) => (
            <circle
              className="fill-white/25 stroke-white/70"
              cx={centre}
              cy={floorY}
              // biome-ignore lint/suspicious/noArrayIndexKey: a fixed pool of circles reused by index
              key={i}
              r={1}
              ref={(el) => {
                bubblesRef.current[i] = el;
              }}
              strokeWidth={0.75}
              style={{ opacity: 0 }}
            />
          ))}
          <path
            className={cn(
              "transition-[fill] duration-300",
              low ? LOW_SURFACE : shape.surface
            )}
            d={initialSurface}
            ref={surfaceRef}
          />
          <path
            className="fill-none stroke-white/60"
            d={initialLip}
            ref={lipRef}
            strokeLinecap="round"
            strokeWidth={1}
          />
        </g>

        {/* Graduations, printed on the front of the glass. */}
        {ticks.map((t) => {
          const y = Math.round(levelToY(shape, t) + ry * 0.55);
          const tickValue = min + t * (max - min);
          return (
            <g key={t}>
              <line
                className="stroke-zinc-900/25 dark:stroke-white/30"
                strokeWidth={1}
                x1={right - 14}
                x2={right - 4}
                y1={y}
                y2={y}
              />
              <text
                className="fill-zinc-500 text-[11px] tabular-nums dark:fill-zinc-400"
                dominantBaseline="middle"
                x={right + 8}
                y={y}
              >
                {formatValue(tickValue)}
              </text>
            </g>
          );
        })}

        {/* The glass itself: rim, walls and the front of the floor. */}
        <ellipse
          className="fill-none stroke-zinc-300 dark:stroke-zinc-700"
          cx={centre}
          cy={rimY}
          rx={radius}
          ry={ry}
          strokeWidth={1.5}
        />
        <path
          className="fill-none stroke-zinc-300 dark:stroke-zinc-700"
          d={`M${left} ${rimY} L${left} ${floorY} A${radius} ${ry} 0 0 0 ${right} ${floorY} L${right} ${rimY}`}
          strokeWidth={1.5}
        />
        {look === "battery" && <BatteryCap shape={shape} />}
        {look === "tank" && <TankHoops shape={shape} />}
        {/* A strip of reflection down the left wall. */}
        <line
          className="stroke-white/50 dark:stroke-white/10"
          strokeLinecap="round"
          strokeWidth={3}
          x1={left + 9}
          x2={left + 9}
          y1={rimY + 22}
          y2={floorY - 14}
        />
      </svg>
    </div>
  );
}
