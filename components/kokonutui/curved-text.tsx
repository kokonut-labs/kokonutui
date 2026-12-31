"use client";

/**
 * @author: @dorianbaffier
 * @description: Curved Text
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { useAnimationFrame, useInView, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const WIDTH = 720;
const HEIGHT = 330;
/** Where the line runs when it is flat. */
const MIDDLE = 190;
const LEFT = 70;
const LENGTH = WIDTH - LEFT * 2;
const MAX_SIZE = 87;
/** How far a point can be pulled, up and down. */
const REACH = 100;

/** Heights of five points along the line. Up is positive. */
const CURVES = {
  arch: [-62, 28, 58, 28, -62],
  smile: [54, -18, -42, -18, 54],
  wave: [-12, 32, 0, -32, 12],
  rise: [-66, -48, 0, 48, 66],
  flat: [0, 0, 0, 0, 0],
};

export type CurveName = keyof typeof CURVES;

const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));

/**
 * A natural cubic spline through every point, as Béziers. Its bend changes
 * smoothly along the whole line, so letters never bunch up at a point.
 */
function drawLine(heights: number[]) {
  const ys = heights.map((height) => MIDDLE - height);
  const last = ys.length - 1;
  const gap = LENGTH / last;
  // Solve for the slope at each point (Thomas algorithm).
  const c: number[] = [];
  const d: number[] = [];
  ys.forEach((_, i) => {
    const before = i === 0 ? 0 : 1;
    const weight = (i === 0 || i === last ? 2 : 4) - before * (c[i - 1] ?? 0);
    const rise = 3 * (ys[Math.min(last, i + 1)] - ys[Math.max(0, i - 1)]);
    c.push(1 / weight);
    d.push((rise - before * (d[i - 1] ?? 0)) / weight);
  });
  const slope = [...d];
  for (let i = last - 1; i >= 0; i--) {
    slope[i] = d[i] - c[i] * slope[i + 1];
  }
  let path = `M${LEFT} ${ys[0].toFixed(1)}`;
  for (let i = 0; i < last; i++) {
    const x = LEFT + i * gap;
    path += `C${x + gap / 3} ${(ys[i] + slope[i] / 3).toFixed(1)} ${x + (gap * 2) / 3} ${(ys[i + 1] - slope[i + 1] / 3).toFixed(1)} ${x + gap} ${ys[i + 1].toFixed(1)}`;
  }
  return path;
}

interface Line {
  heights: number[];
  speeds: number[];
  target: number[];
  grab: { x: number; y: number; from: number[] } | null;
}

/** One step of the springs. Held, the line is stiff; let go, it wobbles. */
function spring(line: Line, dt: number) {
  const stiffness = line.grab ? 900 : 170;
  const damping = line.grab ? 54 : 11;
  const t = dt / 3;
  for (let step = 0; step < 3; step++) {
    line.heights.forEach((height, i) => {
      line.speeds[i] +=
        ((line.target[i] - height) * stiffness - line.speeds[i] * damping) * t;
      line.heights[i] += line.speeds[i] * t;
    });
  }
}

const settled = (line: Line) =>
  line.heights.every(
    (height, i) =>
      Math.abs(line.target[i] - height) < 0.02 && Math.abs(line.speeds[i]) < 0.1
  );

/** The pointer in the drawing's own units. */
function locate(event: ReactPointerEvent<SVGSVGElement>) {
  const box = event.currentTarget.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * WIDTH,
    y: ((event.clientY - box.top) / box.height) * HEIGHT,
  };
}

export interface CurvedTextProps
  extends Omit<ComponentProps<"div">, "children"> {
  /** The text on the line. It shrinks to fit when it is long. */
  text?: string;
  /**
   * The shape of the line: a name, or the height of three or more evenly
   * spaced points from -100 to 100, where up is positive.
   */
  curve?: CurveName | number[];
  /** Let people take hold of the line and bend it. */
  interactive?: boolean;
  /** Runs when someone lets go, with the new height of each point. */
  onCurveChange?: (heights: number[]) => void;
}

/**
 * Text on a line you can take hold of anywhere and bend. The spot you grab
 * follows the pointer, the rest gives way around it, and the line springs
 * into place when it is let go or given another shape.
 */
export default function CurvedText({
  text = "Sunday market",
  curve = "arch",
  interactive = true,
  onCurveChange,
  className,
  ref,
  ...props
}: CurvedTextProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const guide = useRef<SVGPathElement>(null);
  const letters = useRef<SVGTextElement>(null);
  const [held, setHeld] = useState(false);
  const [size, setSize] = useState(MAX_SIZE);
  const inView = useInView(root);
  const reduced = useReducedMotion();
  useImperativeHandle(ref, () => root.current as HTMLDivElement);

  const shape = (typeof curve === "string" ? CURVES[curve] : curve).join(" ");
  const count = shape.split(" ").length;
  const line = useRef<Line>({
    heights: new Array(count).fill(0),
    speeds: new Array(count).fill(0),
    target: new Array(count).fill(0),
    grab: null,
  });
  const flat = drawLine(new Array(count).fill(0));

  useEffect(() => {
    const target = shape.split(" ").map(Number);
    if (target.length !== line.current.heights.length) {
      line.current.heights = target.map(() => 0);
      line.current.speeds = target.map(() => 0);
    }
    line.current.target = target;
  }, [shape]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new text has a new length
  useEffect(() => {
    const shrink = () => {
      const el = letters.current;
      const length = el?.getComputedTextLength();
      if (el && length) {
        const now = Number.parseFloat(getComputedStyle(el).fontSize);
        setSize(Math.min(MAX_SIZE, (now * LENGTH) / length));
      }
    };
    shrink();
    document.fonts?.ready.then(shrink);
  }, [text]);

  useAnimationFrame((_, ms) => {
    const now = line.current;
    if (!inView || settled(now)) {
      return;
    }
    if (reduced) {
      now.heights = [...now.target];
      now.speeds = now.speeds.map(() => 0);
    } else {
      spring(now, Math.min(ms, 50) / 1000);
    }
    const d = drawLine(now.heights);
    path.current?.setAttribute("d", d);
    guide.current?.setAttribute("d", d);
  });

  const grab = (event: ReactPointerEvent<SVGSVGElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    line.current.grab = {
      ...locate(event),
      from: [...line.current.heights],
    };
    line.current.target = [...line.current.heights];
    setHeld(true);
  };
  const pull = (event: ReactPointerEvent<SVGSVGElement>) => {
    const { grab: from } = line.current;
    if (!from) {
      return;
    }
    const pointer = locate(event);
    line.current.target = from.from.map((height, i) => {
      // The grabbed spot follows the pointer, its neighbours part way.
      const away = (from.x - LEFT) / LENGTH - i / (count - 1);
      const share = Math.exp(-((away * 4) ** 2) / 1.5);
      return clamp(height + (from.y - pointer.y) * share, -REACH, REACH);
    });
  };
  const release = () => {
    if (!line.current.grab) {
      return;
    }
    line.current.grab = null;
    setHeld(false);
    onCurveChange?.(line.current.target.map(Math.round));
  };

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-[720px] text-[#e0301e] dark:text-[#ff5a45]",
        className
      )}
      ref={root}
    >
      <span className="sr-only">{text}</span>
      <svg
        aria-hidden="true"
        className={cn(
          "block w-full select-none overflow-visible",
          interactive && "touch-none",
          interactive && (held ? "cursor-grabbing" : "cursor-grab")
        )}
        onLostPointerCapture={release}
        onPointerDown={interactive ? grab : undefined}
        onPointerMove={interactive ? pull : undefined}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      >
        <path d={flat} fill="none" id={id} ref={path} />
        <path
          className={cn(
            "transition-opacity duration-200",
            held ? "opacity-60" : "opacity-0"
          )}
          d={flat}
          fill="none"
          ref={guide}
          stroke="currentColor"
          strokeDasharray="1 7"
          strokeLinecap="round"
          strokeWidth="2.5"
          transform="translate(0 14)"
        />
        <text
          className="font-bold"
          fill="currentColor"
          ref={letters}
          style={{ fontSize: size, letterSpacing: "-0.02em" }}
          textAnchor="middle"
        >
          <textPath href={`#${id}`} startOffset="50%">
            {text}
          </textPath>
        </text>
        {/* Makes the whole drawing grabbable, not just the letters. */}
        <rect fill="transparent" height={HEIGHT} width={WIDTH} />
      </svg>
    </div>
  );
}
