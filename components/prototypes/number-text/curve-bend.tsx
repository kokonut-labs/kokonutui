"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { clamp, prefersReduced, useFrame } from "./shared";

const W = 720;
const H = 330;
const MID = 190;
const POINTS = 5;
const X0 = 70;
const GAP = (W - X0 * 2) / (POINTS - 1);
const SHAPES = {
  Arch: [62, -28, -58, -28, 62],
  Smile: [-62, 22, 50, 22, -62],
  Wave: [14, -38, 0, 38, -14],
  Rise: [66, 48, 0, -48, -66],
  Flat: [0, 0, 0, 0, 0],
};
type Shape = keyof typeof SHAPES;

/**
 * A natural cubic spline through every point, as Béziers. Its bend changes
 * smoothly along the whole line, so letters never bunch up at a point.
 */
function curve(ys: number[]) {
  const n = ys.length;
  // Solve for the slope at each point (Thomas algorithm).
  const c: number[] = [];
  const d: number[] = [];
  for (let i = 0; i < n; i++) {
    const end = i === 0 || i === n - 1;
    const b = end ? 2 : 4;
    const rhs = 3 * (ys[Math.min(n - 1, i + 1)] - ys[Math.max(0, i - 1)]);
    const a = i === 0 ? 0 : 1;
    const m = b - a * (c[i - 1] ?? 0);
    c.push(1 / m);
    d.push((rhs - a * (d[i - 1] ?? 0)) / m);
  }
  const slope = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    slope[i] = d[i] - (i === n - 1 ? 0 : c[i] * slope[i + 1]);
  }
  let path = `M${X0} ${(MID + ys[0]).toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const x = X0 + i * GAP;
    path += `C${x + GAP / 3} ${(MID + ys[i] + slope[i] / 3).toFixed(1)} ${x + (GAP * 2) / 3} ${(MID + ys[i + 1] - slope[i + 1] / 3).toFixed(1)} ${x + GAP} ${(MID + ys[i + 1]).toFixed(1)}`;
  }
  return path;
}

/** Text on a line you can take hold of anywhere and bend. */
export default function CurveBendDemo() {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const guide = useRef<SVGPathElement>(null);
  const [shape, setShape] = useState<Shape | null>("Arch");
  const [held, setHeld] = useState(false);
  const sim = useRef({
    y: [...SHAPES.Flat],
    v: [0, 0, 0, 0, 0],
    to: [...SHAPES.Arch],
    grab: null as null | { x: number; y: number; from: number[] },
  });

  useEffect(() => {
    if (shape) {
      sim.current.to = [...SHAPES[shape]];
    }
  }, [shape]);

  useFrame(box, (dt) => {
    const s = sim.current;
    const still = prefersReduced();
    for (let i = 0; i < POINTS; i++) {
      if (still) {
        s.y[i] = s.to[i];
        continue;
      }
      // Held: stiff, so the line stays under the pointer. Free: it wobbles.
      const k = s.grab ? 900 : 170;
      const c = s.grab ? 54 : 11;
      for (let n = 0; n < 3; n++) {
        const t = dt / 3;
        s.v[i] += ((s.to[i] - s.y[i]) * k - s.v[i] * c) * t;
        s.y[i] += s.v[i] * t;
      }
    }
    const d = curve(s.y);
    line.current?.setAttribute("d", d);
    guide.current?.setAttribute("d", d);
  });

  const at = (e: React.PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - b.left) / b.width) * W,
      y: ((e.clientY - b.top) / b.height) * H,
    };
  };

  const start = curve(SHAPES.Flat);

  return (
    <div className="flex w-full max-w-[720px] flex-col items-center gap-3">
      <div className="w-full touch-none" ref={box}>
        <span className="sr-only">Sunday market</span>
        <svg
          aria-hidden="true"
          className={cn(
            "w-full select-none overflow-visible",
            held ? "cursor-grabbing" : "cursor-grab"
          )}
          onPointerCancel={() => {
            sim.current.grab = null;
            setHeld(false);
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            sim.current.grab = { ...at(e), from: [...sim.current.y] };
            sim.current.to = [...sim.current.y];
            setHeld(true);
            setShape(null);
          }}
          onPointerMove={(e) => {
            const g = sim.current.grab;
            if (!g) {
              return;
            }
            const p = at(e);
            const near = (g.x - X0) / GAP;
            sim.current.to = g.from.map((y, i) => {
              // The grabbed spot follows the pointer, its neighbours part way.
              const pull = Math.exp(-((i - near) ** 2) / 1.5);
              return clamp(y + (p.y - g.y) * pull, -105, 95);
            });
          }}
          onPointerUp={() => {
            sim.current.grab = null;
            setHeld(false);
          }}
          viewBox={`0 0 ${W} ${H}`}
        >
          <path d={start} fill="none" id={id} ref={line} />
          <path
            className={cn(
              "stroke-[#e0301e] transition-opacity duration-200",
              held ? "opacity-60" : "opacity-0"
            )}
            d={start}
            fill="none"
            ref={guide}
            strokeDasharray="1 7"
            strokeLinecap="round"
            strokeWidth="2.5"
            transform="translate(0 14)"
          />
          <text
            className="fill-[#e0301e] font-bold dark:fill-[#ff5a45]"
            fontSize="87"
            letterSpacing="-3.5"
            textAnchor="middle"
          >
            <textPath href={`#${id}`} startOffset="50%">
              Sunday market
            </textPath>
          </text>
          <rect fill="transparent" height={H} width={W} />
        </svg>
      </div>
      <fieldset className="flex rounded-full bg-zinc-100 p-1 dark:bg-zinc-800">
        <legend className="sr-only">Curve</legend>
        {(Object.keys(SHAPES) as Shape[]).map((name) => (
          <button
            aria-pressed={shape === name}
            className={cn(
              "h-8 rounded-full px-3 font-medium text-[13px] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900/40 focus-visible:ring-inset sm:px-4 dark:focus-visible:ring-white/50",
              shape === name
                ? "bg-white text-zinc-900 shadow-[0_1px_2px_rgb(0_0_0/0.12)] dark:bg-zinc-600 dark:text-white"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            )}
            key={name}
            onClick={() => setShape(name)}
            type="button"
          >
            {name}
          </button>
        ))}
      </fieldset>
    </div>
  );
}
