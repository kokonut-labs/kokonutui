"use client";

/**
 * @author: @kokonutui
 * @description: AI Sketch
 * @version: 2.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Eraser, Pencil, Play, Undo2 } from "lucide-react";
import {
  AnimatePresence,
  animate,
  MotionConfig,
  motion,
  useInView,
  useReducedMotion,
} from "motion/react";
import { getStroke } from "perfect-freehand";
import {
  type ComponentProps,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

type Point = [number, number];

export type ShapeKind = "box" | "circle" | "diamond" | "triangle";

export interface SketchShape {
  id: string;
  kind: ShapeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

export interface SketchLink {
  id: string;
  from: string;
  to: string;
}

/** The drawing as data: small enough to send to a model as JSON. */
export interface Sketch {
  shapes: SketchShape[];
  links: SketchLink[];
}

export interface SketchReading {
  /** Names for the shapes, by shape id. */
  labels?: Record<string, string>;
  /** One line under the canvas. Defaults to the flow in words. */
  caption?: string;
}

export interface AISketchProps
  extends Omit<ComponentProps<"div">, "children" | "onKeyDown" | "onChange"> {
  /**
   * Called when the pen rests. Send the sketch to your model and return what
   * it read. Without it, a demo drawing plays first.
   */
  read?: (sketch: Sketch) => Promise<SketchReading> | SketchReading;
  onChange?: (sketch: Sketch) => void;
  onSend?: (sketch: Sketch) => void;
  /**
   * Draws a screen of your own for the shape someone is on. Without it, each
   * shape becomes a simple screen that follows the arrows.
   */
  renderScreen?: (shape: SketchShape, go: (id: string) => void) => ReactNode;
  sendLabel?: string;
  /** Canvas height in pixels. */
  height?: number;
  className?: string;
}

/** A stroke the canvas did not turn into anything: a line, or handwriting. */
interface Ink {
  id: string;
  points: Point[];
  straight: boolean;
}

/** What is on the canvas, plus the strokes each piece was drawn with. */
interface Drawing extends Sketch {
  ink: Ink[];
  raw: Record<string, Point[]>;
}

const EMPTY: Drawing = { shapes: [], links: [], ink: [], raw: {} };
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const SAMPLES = 72;
const GRID = 8;
const MIN_SHAPE = 34;
const LINK_REACH = 34;
const LINK_GAP = 7;
const REST_MS = 700;
const UNSAFE_ID = /[^\w-]/g;

const KINDS: Record<ShapeKind, { color: string; name: string }> = {
  box: { color: "text-sky-600 dark:text-sky-400", name: "box" },
  circle: { color: "text-emerald-700 dark:text-emerald-400", name: "circle" },
  diamond: { color: "text-orange-600 dark:text-orange-500", name: "diamond" },
  triangle: { color: "text-violet-600 dark:text-violet-400", name: "triangle" },
};

/* -------------------------------------------------------------- geometry */

const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const snap = (n: number) => Math.round(n / GRID) * GRID;

function lengthOf(points: Point[]) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += distance(points[i - 1], points[i]);
  }
  return total;
}

function boundsOf(points: Point[]) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** The same line, as `count` evenly spaced points. */
function resample(points: Point[], count = SAMPLES): Point[] {
  const step = lengthOf(points) / (count - 1);
  if (step === 0) {
    return Array.from({ length: count }, () => points[0]);
  }
  const out: Point[] = [points[0]];
  let carried = 0;
  for (let i = 1; i < points.length; i++) {
    let from = points[i - 1];
    let left = distance(from, points[i]);
    while (carried + left >= step && out.length < count) {
      const t = (step - carried) / left;
      from = [lerp(from[0], points[i][0], t), lerp(from[1], points[i][1], t)];
      out.push(from);
      left = distance(from, points[i]);
      carried = 0;
    }
    carried += left;
  }
  while (out.length < count) {
    out.push(points.at(-1) as Point);
  }
  return out;
}

type Frame = Pick<SketchShape, "kind" | "x" | "y" | "w" | "h">;

function cornersOf({ kind, x, y, w, h }: Frame): Point[] {
  if (kind === "diamond") {
    return [
      [x + w / 2, y],
      [x + w, y + h / 2],
      [x + w / 2, y + h],
      [x, y + h / 2],
    ];
  }
  if (kind === "triangle") {
    return [
      [x + w / 2, y],
      [x + w, y + h],
      [x, y + h],
    ];
  }
  return [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
}

/** Points around the finished shape, corners rounded. */
function outlineOf(frame: Frame): Point[] {
  const { kind, x, y, w, h } = frame;
  if (kind === "circle") {
    return Array.from({ length: SAMPLES }, (_, i) => {
      const a = (i / (SAMPLES - 1)) * Math.PI * 2 - Math.PI / 2;
      return [
        x + w / 2 + (Math.cos(a) * w) / 2,
        y + h / 2 + (Math.sin(a) * h) / 2,
      ];
    });
  }
  const corners = cornersOf(frame);
  const radius = Math.min(w, h) * (kind === "box" ? 0.22 : 0.12);
  const points: Point[] = [];
  corners.forEach((corner, i) => {
    const before = corners.at(i - 1) as Point;
    const after = corners[(i + 1) % corners.length];
    const start = toward(corner, before, radius);
    const end = toward(corner, after, radius);
    for (let s = 0; s <= 6; s++) {
      const t = s / 6;
      points.push([
        lerp(lerp(start[0], corner[0], t), lerp(corner[0], end[0], t), t),
        lerp(lerp(start[1], corner[1], t), lerp(corner[1], end[1], t), t),
      ]);
    }
  });
  points.push(points[0]);
  return points;
}

function toward(from: Point, to: Point, by: number): Point {
  const t = Math.min(0.5, by / (distance(from, to) || 1));
  return [lerp(from[0], to[0], t), lerp(from[1], to[1], t)];
}

/** Turns the target so its points line up with how the stroke was drawn. */
function align(target: Point[], raw: Point[]): Point[] {
  const ring = target.slice(0, -1);
  let best = target;
  let least = Number.POSITIVE_INFINITY;
  for (const way of [ring, [...ring].reverse()]) {
    for (let offset = 0; offset < way.length; offset += 2) {
      let sum = 0;
      for (let i = 0; i < raw.length; i += 4) {
        sum += distance(raw[i], way[(i + offset) % way.length]);
      }
      if (sum < least) {
        least = sum;
        best = raw.map((_, i) => way[(i + offset) % way.length]);
      }
    }
  }
  return best;
}

function distanceToOutline(point: Point, outline: Point[]) {
  return Math.min(...outline.map((p) => distance(p, point)));
}

const centerOf = (s: Frame): Point => [s.x + s.w / 2, s.y + s.h / 2];
const contains = (s: Frame, [px, py]: Point) =>
  px > s.x && px < s.x + s.w && py > s.y && py < s.y + s.h;

/** Where a line from the middle of a shape leaves its edge. */
function edgeToward(shape: SketchShape, to: Point): Point {
  const from = centerOf(shape);
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const ax = Math.abs(dx) / (shape.w / 2);
  const ay = Math.abs(dy) / (shape.h / 2);
  let t = 1 / (Math.max(ax, ay) || 1);
  if (shape.kind === "diamond" || shape.kind === "triangle") {
    t = 1 / (ax + ay || 1);
  } else if (shape.kind === "circle") {
    t = 1 / (Math.hypot(ax, ay) || 1);
  }
  const length = Math.hypot(dx, dy) || 1;
  const reach = Math.min(0.48, t + LINK_GAP / length);
  return [from[0] + dx * reach, from[1] + dy * reach];
}

function linkEnds(link: SketchLink, shapes: SketchShape[]) {
  const from = shapes.find((s) => s.id === link.from);
  const to = shapes.find((s) => s.id === link.to);
  if (!(from && to)) {
    return null;
  }
  return [edgeToward(from, centerOf(to)), edgeToward(to, centerOf(from))] as [
    Point,
    Point,
  ];
}

/* ------------------------------------------------------------- reading ink */

/** The closed shape a stroke fits best, or nothing if none is close. */
function recognise(points: Point[]): ShapeKind | null {
  const { x, y, w, h } = boundsOf(points);
  const diagonal = Math.hypot(w, h);
  const gap = distance(points[0], points.at(-1) as Point);
  if (Math.min(w, h) < MIN_SHAPE || gap > diagonal * 0.34) {
    return null;
  }
  const raw = resample(points, 48);
  let best: ShapeKind | null = null;
  let least = diagonal * 0.075;
  for (const kind of Object.keys(KINDS) as ShapeKind[]) {
    const outline = resample(outlineOf({ kind, x, y, w, h }), 96);
    const there = raw.reduce((n, p) => n + distanceToOutline(p, outline), 0);
    const back = outline.reduce((n, p) => n + distanceToOutline(p, raw), 0);
    const error = there / raw.length + back / outline.length;
    if (error < least * 2) {
      least = error / 2;
      best = kind;
    }
  }
  return best;
}

/** Fits a new shape to the grid, and to neighbours it nearly lines up with. */
function settle(
  kind: ShapeKind,
  points: Point[],
  shapes: SketchShape[]
): Frame {
  const raw = boundsOf(points);
  let w = Math.max(MIN_SHAPE, snap(raw.w));
  let h = Math.max(MIN_SHAPE, snap(raw.h));
  const round = Math.abs(w - h) < Math.max(w, h) * 0.22;
  if (round && kind !== "triangle") {
    w = snap((w + h) / 2);
    h = w;
  }
  for (const other of shapes) {
    if (other.kind === kind && Math.abs(other.w - w) < 26) {
      w = other.w;
    }
    if (other.kind === kind && Math.abs(other.h - h) < 20) {
      h = other.h;
    }
  }
  let cx = raw.x + raw.w / 2;
  let cy = raw.y + raw.h / 2;
  for (const other of shapes) {
    const [ox, oy] = centerOf(other);
    cx = Math.abs(ox - cx) < 18 ? ox : cx;
    cy = Math.abs(oy - cy) < 18 ? oy : cy;
  }
  return { kind, x: cx - w / 2, y: cy - h / 2, w, h };
}

/** Back and forth over the same spot, the way people cross things out. */
function isScribble(points: Point[]) {
  const { w, h } = boundsOf(points);
  const axis = w > h ? 0 : 1;
  const path = resample(points, 60);
  let turns = 0;
  let heading = 0;
  for (let i = 3; i < path.length; i += 3) {
    const step = Math.sign(path[i][axis] - path[i - 3][axis]);
    if (step !== 0 && heading !== 0 && step !== heading) {
      turns++;
    }
    heading = step || heading;
  }
  return turns >= 5 && lengthOf(points) > Math.hypot(w, h) * 3;
}

function nearestShape(point: Point, shapes: SketchShape[]) {
  let best: SketchShape | undefined;
  let least = LINK_REACH;
  for (const shape of shapes) {
    const away = contains(shape, point)
      ? 0
      : distanceToOutline(point, resample(outlineOf(shape), 96));
    if (away < least) {
      least = away;
      best = shape;
    }
  }
  return best;
}

/** Drops an arrowhead drawn in the same stroke as its line. */
function withoutHead(points: Point[]) {
  let far = 0;
  points.forEach((p, i) => {
    if (distance(p, points[0]) > distance(points[far], points[0])) {
      far = i;
    }
  });
  return points.slice(0, far + 1);
}

function erase(drawing: Drawing, points: Point[]): Drawing | null {
  const area = boundsOf(points);
  const hit = (p: Point) => contains({ kind: "box", ...area }, p);
  const gone = new Set(
    drawing.shapes.filter((s) => hit(centerOf(s))).map((s) => s.id)
  );
  const links = drawing.links.filter((link) => {
    const ends = linkEnds(link, drawing.shapes);
    const middle: Point = ends
      ? [(ends[0][0] + ends[1][0]) / 2, (ends[0][1] + ends[1][1]) / 2]
      : [0, 0];
    return !(gone.has(link.from) || gone.has(link.to) || hit(middle));
  });
  const ink = drawing.ink.filter((i) => !hit(i.points[SAMPLES / 2]));
  const same =
    gone.size === 0 &&
    links.length === drawing.links.length &&
    ink.length === drawing.ink.length;
  return same
    ? null
    : {
        ...drawing,
        shapes: drawing.shapes.filter((s) => !gone.has(s.id)),
        links,
        ink,
      };
}

/** Reads one finished stroke into the drawing. */
function addStroke(drawing: Drawing, points: Point[], id: string): Drawing {
  if (isScribble(points)) {
    const erased = erase(drawing, points);
    if (erased) {
      return erased;
    }
  }
  const kind = recognise(points);
  if (kind) {
    const shape = { id, ...settle(kind, points, drawing.shapes) };
    return {
      ...drawing,
      shapes: [...drawing.shapes, shape],
      raw: { ...drawing.raw, [id]: resample(points) },
    };
  }
  const line = withoutHead(points);
  const start = line[0];
  const end = line.at(-1) as Point;
  const straight = distance(start, end) > lengthOf(line) * 0.9;
  const from = nearestShape(start, drawing.shapes);
  const to = nearestShape(end, drawing.shapes);
  if (from && to && from.id !== to.id) {
    const known = drawing.links.some(
      (l) => l.from === from.id && l.to === to.id
    );
    return known
      ? drawing
      : {
          ...drawing,
          links: [...drawing.links, { id, from: from.id, to: to.id }],
          raw: { ...drawing.raw, [id]: resample(line) },
        };
  }
  // A small mark at the tip of a link is its arrowhead, which it already has.
  const { w, h } = boundsOf(points);
  const atTip = drawing.links.some((link) => {
    const ends = linkEnds(link, drawing.shapes);
    return (
      ends &&
      distance(ends[1], centerOf({ kind: "box", ...boundsOf(points) })) < 26
    );
  });
  if (atTip && Math.max(w, h) < 40) {
    return drawing;
  }
  return {
    ...drawing,
    ink: [
      ...drawing.ink,
      { id, straight, points: resample(straight ? line : points) },
    ],
  };
}

/** The drawing in words, following the arrows. */
function describe({ shapes, links }: Sketch) {
  if (shapes.length === 0) {
    return "";
  }
  const nameOf = (id: string) => {
    const shape = shapes.find((s) => s.id === id);
    return shape?.label || `the ${KINDS[shape?.kind ?? "box"].name}`;
  };
  if (links.length === 0) {
    const counts = (Object.keys(KINDS) as ShapeKind[]).flatMap((kind) => {
      const n = shapes.filter((s) => s.kind === kind).length;
      const plural = kind === "box" ? "boxes" : `${KINDS[kind].name}s`;
      return n === 0
        ? []
        : [n === 1 ? `1 ${KINDS[kind].name}` : `${n} ${plural}`];
    });
    return `${counts.join(", ")} so far.`;
  }
  // Follow each start until the flow splits, ends or comes back on itself.
  const nextOf = (id: string) => links.filter((l) => l.from === id);
  const starts = shapes.filter(
    (s) => nextOf(s.id).length > 0 && !links.some((l) => l.to === s.id)
  );
  const flows = (starts.length > 0 ? starts : shapes.slice(0, 1)).map((s) => {
    const steps = [nameOf(s.id)];
    const seen = new Set([s.id]);
    let next = nextOf(s.id);
    while (next.length > 0) {
      steps.push(next.map((l) => nameOf(l.to)).join(" or "));
      const [{ to }] = next;
      const stop = next.length > 1 || seen.has(to);
      seen.add(to);
      next = stop ? [] : nextOf(to);
    }
    return steps.join(" → ");
  });
  const text = flows.join(", ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/* ------------------------------------------------------------------ paths */

function inkPath(points: Point[], width: number, thinning: number) {
  const outline = getStroke(points, {
    size: width,
    thinning,
    smoothing: 0.6,
    streamline: 0.35,
  }) as Point[];
  if (outline.length < 4) {
    return "";
  }
  const middle = (a: Point, b: Point) =>
    `${((a[0] + b[0]) / 2).toFixed(2)} ${((a[1] + b[1]) / 2).toFixed(2)}`;
  let d = `M${middle(outline[0], outline[1])}`;
  for (let i = 1; i < outline.length; i++) {
    const p = outline[i];
    d += `Q${p[0].toFixed(2)} ${p[1].toFixed(2)} ${middle(p, outline[(i + 1) % outline.length])}`;
  }
  return `${d}Z`;
}

const linePath = (points: Point[]) =>
  `M${points.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join("L")}`;

/** A 4×4 Bayer matrix: the order in which pixels switch on. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const PIXEL = 2;
const FILL_STEPS = [0, 1, 2];

/* ------------------------------------------------------------------- demo */

const DEMO_LABELS = ["Sign up", "Paid?", "Welcome", "Remind"];
const DEFAULT_HEIGHT = 300;

/** Strokes drawn by an unsteady hand, laid out for the canvas. */
function demoStrokes(width: number, height: number): Point[][] {
  const middle = width / 2;
  const short = Math.min(1, height / DEFAULT_HEIGHT);
  const fit = Math.min(short, width / 460);
  const wobble = (points: Point[], seed: number, size = 4 * fit) =>
    points.map(
      ([x, y], i): Point => [
        x + Math.sin(i * 0.19 + seed) * size + Math.sin(i * 0.53 + seed) * 0.8,
        y + Math.cos(i * 0.17 + seed * 2) * size + Math.cos(i * 0.61) * 0.8,
      ]
    );
  const loop = (frame: Frame, seed: number) => {
    const ring = resample(outlineOf(frame), 80);
    // Hands overshoot the start when they close a shape.
    return wobble([...ring, ...ring.slice(1, 6)], seed);
  };
  const line = (a: Point, b: Point, seed: number) =>
    wobble(resample([a, b], 40), seed, 3 * fit);
  const box = { w: 112 * fit, h: 64 * Math.max(fit, 0.85 * short) };
  const diamond = 100 * fit;
  const circle = 82 * fit;
  const top = 92 * short;
  const left = 20 * fit + box.w / 2;
  const right = width - 20 * fit - circle / 2;
  const place = (
    kind: ShapeKind,
    cx: number,
    cy: number,
    w: number,
    h = w
  ) => ({
    kind,
    x: cx - w / 2,
    y: cy - h / 2,
    w,
    h,
  });
  return [
    loop(place("box", left, top, box.w, box.h), 0.4),
    loop(place("diamond", middle, top, diamond), 1.7),
    line([left + box.w / 2 + 4, top + 5], [middle - diamond / 2, top - 4], 2.1),
    loop(place("circle", right, top, circle), 3.2),
    line(
      [middle + diamond / 2, top + 4],
      [right - circle / 2 - 4, top - 2],
      0.9
    ),
    loop(place("box", middle, 236 * short, box.w, box.h), 5.1),
    line([middle + 3, top + diamond / 2], [middle - 4, 200 * short], 4.4),
  ];
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });

/** Plays a stroke at hand speed, slowing into the end. */
function trace(
  points: Point[],
  signal: AbortSignal,
  onPoint: (drawn: Point[]) => void
) {
  const ms = 260 + lengthOf(points) * 1.5;
  return new Promise<void>((resolve, reject) => {
    const run = animate(0, 1, {
      duration: ms / 1000,
      ease: [0.45, 0.05, 0.35, 1],
      onUpdate: (t) =>
        onPoint(points.slice(0, Math.max(2, Math.ceil(t * points.length)))),
      onComplete: resolve,
    });
    signal.addEventListener("abort", () => {
      run.stop();
      reject(signal.reason);
    });
  });
}

/* -------------------------------------------------------------- component */

export default function AISketch({
  read,
  onChange,
  onSend,
  renderScreen,
  sendLabel = "Build it",
  height = DEFAULT_HEIGHT,
  className,
  ...props
}: AISketchProps) {
  const uid = useId().replace(UNSAFE_ID, "");
  const canvas = useRef<HTMLDivElement>(null);
  const live = useRef<SVGPathElement>(null);
  const pen = useRef<HTMLSpanElement>(null);
  const stroke = useRef<Point[] | null>(null);
  const count = useRef(0);
  const [drawing, setDrawing] = useState<Drawing>(EMPTY);
  const [history, setHistory] = useState<Drawing[]>([]);
  const [caption, setCaption] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  /** The shape whose screen is showing, once built, and where it came from. */
  const [stop, setStop] = useState<Stop | null>(null);
  const built = stop !== null;
  const isDemo = !read;

  const latest = useRef(drawing);
  const callbacks = useRef({ onChange, read });
  useEffect(() => {
    latest.current = drawing;
    callbacks.current = { onChange, read };
  });

  const showLive = useCallback((points: Point[] | null) => {
    live.current?.setAttribute("d", points ? inkPath(points, 5, 0.55) : "");
    const tip = points?.at(-1);
    if (pen.current) {
      pen.current.style.opacity = tip ? "1" : "0";
      if (tip) {
        pen.current.style.transform = `translate(${tip[0]}px, ${tip[1]}px)`;
      }
    }
  }, []);

  const commit = useCallback((next: Drawing) => {
    const before = latest.current;
    if (next === before) {
      return;
    }
    latest.current = next;
    setHistory((all) => [...all, before]);
    setDrawing(next);
    setStop(null);
    callbacks.current.onChange?.({ shapes: next.shapes, links: next.links });
  }, []);

  const finish = useCallback(
    (points: Point[]) => {
      count.current++;
      commit(addStroke(latest.current, points, `s${count.current}`));
    },
    [commit]
  );

  const name = useCallback((labels: Record<string, string>) => {
    const next = {
      ...latest.current,
      shapes: latest.current.shapes.map((s) =>
        labels[s.id] ? { ...s, label: labels[s.id] } : s
      ),
    };
    latest.current = next;
    setDrawing(next);
  }, []);

  const build = useCallback(() => {
    const first = startOf(latest.current);
    if (first) {
      setStop({ at: first.id, turn: 0 });
    }
  }, []);

  const stopDemo = useDemo({
    enabled: isDemo,
    canvas,
    showLive,
    finish,
    name,
    build,
    drawing: latest,
  });

  // The pen rested: ask the model what it sees.
  const { shapes, links } = drawing;
  /** The shapes as `read` last named them. */
  const named = useRef<Drawing["shapes"]>(null);
  useEffect(() => {
    if (shapes.length === 0) {
      setCaption("");
      return;
    }
    const ask = callbacks.current.read;
    // Naming the shapes isn't a new drawing, so it doesn't ask again.
    if (!ask || shapes === named.current) {
      return;
    }
    let current = true;
    const timer = setTimeout(async () => {
      // A failed reading keeps the last caption; the next stroke asks again.
      const reading = await Promise.resolve()
        .then(() => ask({ shapes, links }))
        .catch(() => null);
      if (current && reading) {
        setCaption(reading.caption ?? "");
        // Only names shapes that have none, so a typed label stays.
        const fresh = Object.entries(reading.labels ?? {}).filter(
          ([id, label]) => label && shapes.some((s) => s.id === id && !s.label)
        );
        if (fresh.length > 0) {
          name(Object.fromEntries(fresh));
          named.current = latest.current.shapes;
        }
      }
    }, REST_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [shapes, links, name]);

  const at = (event: ReactPointerEvent | PointerEvent): Point => {
    const box = canvas.current?.getBoundingClientRect();
    return [event.clientX - (box?.left ?? 0), event.clientY - (box?.top ?? 0)];
  };

  const start = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (stroke.current || event.button !== 0 || editing || built) {
      return;
    }
    if (stopDemo()) {
      latest.current = EMPTY;
      setDrawing(EMPTY);
      setHistory([]);
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    stroke.current = [at(event)];
  };

  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!stroke.current) {
      return;
    }
    const events = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const steps = events.length > 0 ? events : [event.nativeEvent];
    stroke.current.push(...steps.map(at));
    live.current?.setAttribute("d", inkPath(stroke.current, 5, 0.55));
  };

  const end = () => {
    const points = stroke.current;
    stroke.current = null;
    if (!points) {
      return;
    }
    showLive(null);
    if (lengthOf(points) > 10) {
      finish(points);
      return;
    }
    // A tap on a shape names it.
    const tapped = latest.current.shapes
      .filter((s) => contains(s, points[0]))
      .at(-1);
    if (tapped) {
      setEditing(tapped.id);
    }
  };

  const undo = () => {
    const before = history.at(-1);
    if (before) {
      stopDemo();
      latest.current = before;
      setDrawing(before);
      setStop(null);
      setHistory((all) => all.slice(0, -1));
      onChange?.({ shapes: before.shapes, links: before.links });
    }
  };

  const clear = () => {
    stopDemo();
    commit(EMPTY);
  };

  const send = () => {
    stopDemo();
    if (built) {
      setStop(null);
      return;
    }
    build();
    onSend?.({ shapes, links });
  };

  const go = (id: string) =>
    setStop((now) =>
      now ? { at: id, from: now.at, turn: now.turn + 1 } : now
    );
  const here = shapes.find((s) => s.id === stop?.at);

  const empty =
    shapes.length === 0 && links.length === 0 && drawing.ink.length === 0;
  const text = built
    ? `${shapes.length} ${shapes.length === 1 ? "screen" : "screens"}. Press through them.`
    : caption || describe(drawing);

  return (
    <MotionConfig reducedMotion="user">
      {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/noNoninteractiveElementInteractions: only adds the undo shortcut; Undo has its own button */}
      <div
        {...props}
        className={cn(
          "w-full max-w-lg overflow-hidden rounded-[26px] bg-white text-zinc-900 outline-hidden ring-1 ring-black/[0.07] dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/[0.08]",
          "shadow-[0_1px_2px_rgb(0_0_0/0.04),0_16px_40px_-20px_rgb(0_0_0/0.2)] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.05)]",
          className
        )}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === "z" && !editing) {
            e.preventDefault();
            undo();
          }
        }}
        // A press on the canvas focuses the card, so the shortcut reaches it.
        tabIndex={-1}
      >
        <div
          className={cn(
            "relative select-none overflow-hidden",
            built ? "cursor-default" : "cursor-crosshair touch-none",
            "bg-[length:16px_16px] bg-[radial-gradient(circle,rgb(0_0_0/0.13)_0.75px,transparent_1px)] dark:bg-[radial-gradient(circle,rgb(255_255_255/0.14)_0.75px,transparent_1px)]"
          )}
          onPointerCancel={end}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          ref={canvas}
          style={{ height }}
        >
          <MapLayer canvas={canvas} shapes={shapes} small={built}>
            <svg
              aria-label={text || "Empty canvas"}
              className="absolute inset-0 size-full"
              role="img"
            >
              <defs>
                {(Object.keys(KINDS) as ShapeKind[]).map((kind) =>
                  FILL_STEPS.map((step) => (
                    <pattern
                      className={KINDS[kind].color}
                      height={PIXEL * 4}
                      id={`${uid}-${kind}-${step}`}
                      key={`${kind}-${step}`}
                      patternUnits="userSpaceOnUse"
                      width={PIXEL * 4}
                    >
                      {BAYER.map((order, i) =>
                        Math.floor(order / 2) === step ? (
                          <rect
                            fill="currentColor"
                            height={PIXEL}
                            key={order}
                            width={PIXEL}
                            x={(i % 4) * PIXEL}
                            y={Math.floor(i / 4) * PIXEL}
                          />
                        ) : null
                      )}
                    </pattern>
                  ))
                )}
              </defs>
              <AnimatePresence>
                {drawing.ink.map((ink) => (
                  <InkMark ink={ink} key={ink.id} />
                ))}
                {links.map((link) => {
                  const ends = linkEnds(link, shapes);
                  return ends ? (
                    <LinkMark
                      dim={built}
                      ends={ends}
                      key={link.id}
                      raw={drawing.raw[link.id]}
                    />
                  ) : null;
                })}
                {shapes.map((shape) => (
                  <ShapeMark
                    dim={built && shape.id !== stop.at}
                    key={shape.id}
                    raw={drawing.raw[shape.id]}
                    shape={shape}
                    uid={uid}
                  />
                ))}
              </AnimatePresence>
              <path className="fill-current" ref={live} />
              {stop?.from ? (
                <Hop
                  from={stop.from}
                  key={stop.turn}
                  shapes={shapes}
                  to={stop.at}
                />
              ) : null}
            </svg>

            {shapes.map((shape) => (
              <ShapeLabel
                built={built}
                editing={editing === shape.id}
                key={shape.id}
                onEdit={() => (built ? go(shape.id) : setEditing(shape.id))}
                onName={(label) => {
                  setEditing(null);
                  if (label === (shape.label ?? "")) {
                    return;
                  }
                  commit({
                    ...latest.current,
                    shapes: latest.current.shapes.map((s) =>
                      s.id === shape.id ? { ...s, label } : s
                    ),
                  });
                }}
                shape={shape}
              />
            ))}
          </MapLayer>

          <AnimatePresence>
            {stop && here ? (
              <Screen
                canvas={canvas}
                drawing={drawing}
                key="screen"
                onGo={go}
                renderScreen={renderScreen}
                shape={here}
                uid={uid}
              />
            ) : null}
          </AnimatePresence>

          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 opacity-0 transition-opacity duration-150"
            ref={pen}
          >
            <Pencil
              className="absolute -left-px size-[18px] -translate-y-[17px] fill-white text-zinc-900 dark:fill-zinc-900 dark:text-zinc-100"
              strokeWidth={1.75}
            />
          </span>

          <p
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 flex items-center justify-center px-8 text-center text-[14px] text-zinc-400 transition-opacity duration-200 dark:text-zinc-500",
              empty && history.length > 0 ? "opacity-100" : "opacity-0"
            )}
          >
            Draw a box, a circle, a line between them
          </p>
        </div>

        <div className="flex items-center gap-1 border-black/[0.06] border-t py-2.5 pr-2.5 pl-4 max-sm:gap-0 dark:border-white/[0.07]">
          <p
            aria-live="polite"
            className="mr-1 line-clamp-2 min-h-9 min-w-0 flex-1 content-center text-pretty text-[12px] text-zinc-500 leading-[18px] sm:mr-2 sm:text-[13px] dark:text-zinc-400"
            title={text}
          >
            {text}
          </p>
          <Tool
            disabled={history.length === 0 || built}
            label="Undo"
            onClick={undo}
          >
            <Undo2 className="size-4" strokeWidth={1.75} />
          </Tool>
          <Tool disabled={empty || built} label="Clear" onClick={clear}>
            <Eraser className="size-4" strokeWidth={1.75} />
          </Tool>
          <button
            className={cn(
              "ml-1 flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-zinc-900 pr-4 pl-3.5 font-medium text-[13px] text-white outline-hidden",
              "shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(0_0_0/0.16)] transition-[background-color,opacity] duration-150 hover:bg-zinc-800 active:bg-zinc-700 disabled:opacity-40",
              "focus-visible:ring-2 focus-visible:ring-zinc-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-white dark:text-zinc-900 dark:active:bg-zinc-300 dark:focus-visible:ring-offset-zinc-900 dark:hover:bg-zinc-200"
            )}
            disabled={shapes.length === 0}
            onClick={send}
            type="button"
          >
            {built ? (
              <Pencil aria-hidden="true" className="size-3.5" strokeWidth={2} />
            ) : (
              <Play
                aria-hidden="true"
                className="size-3 fill-current"
                strokeWidth={2}
              />
            )}
            {built ? "Edit" : sendLabel}
          </button>
        </div>
      </div>
    </MotionConfig>
  );
}

/* ------------------------------------------------------------- prototype */

/** Which shape's screen is showing, and the one before it. */
interface Stop {
  at: string;
  from?: string;
  /** Counts the moves, so going the same way twice still shows. */
  turn: number;
}

const INSET = 14;

/** Where the flow begins: a shape nothing points to, else the first drawn. */
function startOf({ shapes, links }: Sketch) {
  return (
    shapes.find(
      (s) =>
        links.some((l) => l.from === s.id) && !links.some((l) => l.to === s.id)
    ) ?? shapes.at(0)
  );
}

const screenWidth = (canvas: number) =>
  Math.min(236, Math.max(168, canvas * 0.47));

/** The drawing, which steps aside and becomes a map while a screen is open. */
function MapLayer({
  canvas,
  small,
  shapes,
  children,
}: {
  canvas: RefObject<HTMLDivElement | null>;
  small: boolean;
  shapes: SketchShape[];
  children: ReactNode;
}) {
  const [transform, setTransform] = useState("translate(0px, 0px) scale(1)");

  useLayoutEffect(() => {
    const el = canvas.current;
    if (!(small && el && shapes.length > 0)) {
      setTransform("translate(0px, 0px) scale(1)");
      return;
    }
    const fit = () => {
      const room = el.clientWidth - screenWidth(el.clientWidth) - INSET;
      const area = boundsOf(
        shapes.flatMap((s) => cornersOf({ ...s, kind: "box" }))
      );
      const scale = Math.min(
        0.62,
        (room - INSET * 2) / area.w,
        (el.clientHeight - INSET * 2) / area.h
      );
      const x = room / 2 - (area.x + area.w / 2) * scale;
      const y = el.clientHeight / 2 - (area.y + area.h / 2) * scale;
      setTransform(`translate(${x}px, ${y}px) scale(${scale})`);
    };
    const sizes = new ResizeObserver(fit);
    sizes.observe(el);
    return () => sizes.disconnect();
  }, [canvas, small, shapes]);

  return (
    <div
      className="absolute inset-0 origin-top-left transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none"
      style={{ transform }}
    >
      {children}
    </div>
  );
}

/** A dot that runs along the arrow from one screen to the next. */
function Hop({
  from,
  to,
  shapes,
}: {
  from: string;
  to: string;
  shapes: SketchShape[];
}) {
  const ends = linkEnds({ id: "", from, to }, shapes);
  if (!ends) {
    return null;
  }
  const [[x1, y1], [x2, y2]] = ends;
  return (
    <motion.circle
      animate={{ cx: x2, cy: y2, opacity: [0, 1, 1, 0] }}
      className="fill-zinc-900 dark:fill-white"
      initial={{ cx: x1, cy: y1, opacity: 0 }}
      r={9}
      transition={{ duration: 0.5, ease: [0.45, 0.05, 0.35, 1] }}
    />
  );
}

const ACCOUNT = /sign|log ?in|account|regist|join/i;
const PAYMENT = /pay|check ?out|card|buy|billing/i;
const MESSAGE = /remind|mail|notif|message|invite/i;

/** What a screen is probably for, from its name. */
function partsOf(label: string): { name: string; value: string }[] {
  if (ACCOUNT.test(label)) {
    return [
      { name: "Email", value: "jo@hey.com" },
      { name: "Password", value: "••••••••" },
    ];
  }
  if (PAYMENT.test(label)) {
    return [
      { name: "Card", value: "•••• 4242" },
      { name: "Expires", value: "08 / 29" },
    ];
  }
  return [];
}

/** What can be pressed on a screen: one button for each arrow out of it. */
function choicesOf(shape: SketchShape, { shapes, links }: Sketch) {
  const next = links.filter((l) => l.from === shape.id);
  if (next.length === 1) {
    return [{ to: next[0].to, name: "Continue" }];
  }
  const asks = next.length === 2 && shape.label?.trim().endsWith("?");
  return next.map(({ to }, i) => ({
    to,
    name: asks
      ? ["Yes", "No"][i]
      : shapes.find((s) => s.id === to)?.label || `Option ${i + 1}`,
  }));
}

/** The screen of the shape someone is on. It opens out of that shape. */
function Screen({
  shape,
  drawing,
  canvas,
  uid,
  renderScreen,
  onGo,
}: {
  shape: SketchShape;
  drawing: Drawing;
  canvas: RefObject<HTMLDivElement | null>;
  uid: string;
  renderScreen: AISketchProps["renderScreen"];
  onGo: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const origin = useRef(shape);

  useLayoutEffect(() => {
    const el = ref.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!(el && canvas.current) || still) {
      return;
    }
    const { x, y, w, h } = origin.current;
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = el;
    const dx = x + w / 2 - (offsetLeft + offsetWidth / 2);
    const dy = y + h / 2 - (offsetTop + offsetHeight / 2);
    const cut = `${Math.max(0, (offsetHeight - h) / 2)}px ${Math.max(0, (offsetWidth - w) / 2)}px`;
    const run = el.animate(
      [
        {
          clipPath: `inset(${cut} round 14px)`,
          transform: `translate(${dx}px, ${dy}px)`,
          opacity: 0,
        },
        { opacity: 1, offset: 0.25 },
        {
          clipPath: "inset(0px 0px round 22px)",
          transform: "translate(0px, 0px)",
          opacity: 1,
        },
      ],
      { duration: 520, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }
    );
    return () => run.cancel();
  }, [canvas]);

  return (
    <motion.div
      className="absolute rounded-[22px] shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_14px_32px_-18px_rgb(0_0_0/0.35)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_14px_32px_-18px_rgb(0_0_0/0.9)]"
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16 } }}
      ref={ref}
      style={{
        top: INSET,
        right: INSET,
        bottom: INSET,
        width: "clamp(168px, 47%, 236px)",
      }}
    >
      <div className="relative h-full overflow-hidden rounded-[22px] bg-white dark:bg-zinc-800">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            animate={{ x: 0, opacity: 1, filter: "blur(0px)" }}
            className="flex h-full w-full flex-col"
            exit={{ x: -28, opacity: 0, filter: "blur(4px)" }}
            initial={{ x: 28, opacity: 0, filter: "blur(4px)" }}
            key={shape.id}
            transition={{ duration: 0.32, ease: EASE_OUT }}
          >
            {renderScreen?.(shape, onGo) ?? (
              <PlainScreen
                drawing={drawing}
                onGo={onGo}
                shape={shape}
                uid={uid}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

const PRESS =
  "h-9 min-w-0 flex-1 truncate rounded-full px-3 font-medium text-[13px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-800";

/** A simple screen made from a shape: its colour, its name, its arrows. */
function PlainScreen({
  shape,
  drawing,
  uid,
  onGo,
}: {
  shape: SketchShape;
  drawing: Drawing;
  uid: string;
  onGo: (id: string) => void;
}) {
  const label =
    shape.label ||
    `Screen ${drawing.shapes.findIndex((s) => s.id === shape.id) + 1}`;
  const choices = choicesOf(shape, drawing);
  const first = startOf(drawing);

  return (
    <>
      <svg aria-hidden="true" className="h-14 w-full shrink-0 opacity-60">
        {FILL_STEPS.map((step) => (
          <rect
            fill={`url(#${uid}-${shape.kind}-${step})`}
            height="100%"
            key={step}
            width="100%"
          />
        ))}
      </svg>
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-4 pt-3.5">
        <h3 className="truncate font-semibold text-[17px] text-zinc-900 leading-6 tracking-[-0.01em] dark:text-zinc-50">
          {label}
        </h3>
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
          <Body label={label} shape={shape} />
        </div>
        <div className="flex shrink-0 gap-2">
          {choices.map(({ to, name }, i) => (
            <button
              className={cn(
                PRESS,
                i === 0
                  ? "bg-zinc-900 text-white hover:bg-zinc-700 active:bg-zinc-600 dark:bg-white dark:text-zinc-900 dark:active:bg-zinc-300 dark:hover:bg-zinc-200"
                  : "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 active:bg-zinc-300 dark:bg-white/[0.1] dark:text-zinc-100 dark:active:bg-white/[0.2] dark:hover:bg-white/[0.15]"
              )}
              key={to}
              onClick={() => onGo(to)}
              type="button"
            >
              {name}
            </button>
          ))}
          {choices.length === 0 && first && first.id !== shape.id ? (
            <button
              className={cn(
                PRESS,
                "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 active:bg-zinc-300 dark:bg-white/[0.1] dark:text-zinc-100 dark:active:bg-white/[0.2] dark:hover:bg-white/[0.15]"
              )}
              onClick={() => onGo(first.id)}
              type="button"
            >
              Start over
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}

const TEXT =
  "text-pretty text-[13px] text-zinc-600 leading-[18px] dark:text-zinc-300";

function Body({ shape, label }: { shape: SketchShape; label: string }) {
  if (shape.kind === "diamond") {
    return <p className={TEXT}>Pick an answer to follow that side.</p>;
  }
  if (shape.kind === "circle") {
    return (
      <>
        <svg
          aria-hidden="true"
          className={cn("size-9", KINDS.circle.color)}
          fill="none"
          viewBox="0 0 36 36"
        >
          <motion.path
            animate={{ pathLength: 1 }}
            d="M7 19.5 14.5 27 29 10.5"
            initial={{ pathLength: 0 }}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3.5"
            transition={{ duration: 0.45, delay: 0.22, ease: EASE_OUT }}
          />
        </svg>
        <p className={TEXT}>You’re all set.</p>
      </>
    );
  }
  if (MESSAGE.test(label)) {
    return (
      <p className="self-start text-pretty rounded-2xl rounded-bl-md bg-zinc-100 px-3 py-2 text-[13px] text-zinc-800 leading-[18px] dark:bg-white/[0.08] dark:text-zinc-100">
        Your place is still here. Want to pick it up again?
      </p>
    );
  }
  const parts = partsOf(label);
  if (parts.length > 0) {
    return parts.map(({ name, value }) => (
      <p
        className="flex h-9 shrink-0 items-center justify-between gap-2 rounded-xl bg-zinc-100 px-3 text-[12.5px] dark:bg-white/[0.07]"
        key={name}
      >
        <span className="text-zinc-500 dark:text-zinc-400">{name}</span>
        <span className="truncate text-zinc-900 dark:text-zinc-100">
          {value}
        </span>
      </p>
    ));
  }
  return ["w-full", "w-4/5", "w-3/5"].map((width) => (
    <span
      className={cn("h-2 rounded-full bg-zinc-100 dark:bg-white/[0.08]", width)}
      key={width}
    />
  ));
}

/** Draws the demo once in view. Returns a function that stops it. */
function useDemo({
  enabled,
  canvas,
  showLive,
  finish,
  name,
  build,
  drawing,
}: {
  enabled: boolean;
  canvas: RefObject<HTMLDivElement | null>;
  showLive: (points: Point[] | null) => void;
  finish: (points: Point[]) => void;
  name: (labels: Record<string, string>) => void;
  build: () => void;
  drawing: RefObject<Drawing>;
}) {
  const inView = useInView(canvas, { once: true, amount: 0.5 });
  const running = useRef<AbortController | null>(null);

  useEffect(() => {
    const { clientWidth: width = 0, clientHeight: height = 0 } =
      canvas.current ?? {};
    if (!(enabled && inView && width)) {
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    running.current = controller;

    const play = async () => {
      await wait(500, signal);
      for (const points of demoStrokes(width, height)) {
        await trace(points, signal, showLive);
        showLive(null);
        finish(points);
        await wait(260, signal);
      }
      await wait(350, signal);
      // The model names what it saw, one shape at a time.
      const ids = drawing.current.shapes.map((s) => s.id);
      for (const [i, id] of ids.entries()) {
        const label = DEMO_LABELS[i] ?? "";
        for (let n = 1; n <= label.length; n++) {
          name({ [id]: label.slice(0, n) });
          await wait(28, signal);
        }
      }
      await wait(900, signal);
      running.current = null;
      build();
    };
    play().catch(() => undefined);
    return () => controller.abort();
  }, [enabled, inView, canvas, showLive, finish, name, build, drawing]);

  return useCallback(() => {
    if (!running.current) {
      return false;
    }
    running.current.abort();
    running.current = null;
    showLive(null);
    return true;
  }, [showLive]);
}

/** Bends the drawn stroke into its finished line, then hands over to it. */
function useMorph(raw: Point[] | undefined, target: Point[]) {
  const ink = useRef<SVGPathElement>(null);
  const reduceMotion = useReducedMotion();
  const [settled, setSettled] = useState(false);
  const goal = useRef(target);

  useEffect(() => {
    if (!raw || reduceMotion) {
      setSettled(true);
      return;
    }
    const run = animate(0, 1, {
      type: "spring",
      duration: 0.6,
      bounce: 0.32,
      onUpdate: (t) => {
        const points = raw.map(
          (p, i): Point => [
            lerp(p[0], goal.current[i][0], t),
            lerp(p[1], goal.current[i][1], t),
          ]
        );
        const calm = Math.min(1, Math.max(0, t));
        ink.current?.setAttribute(
          "d",
          inkPath(points, lerp(5, 2.2, calm), lerp(0.55, 0, calm))
        );
      },
      onComplete: () => setSettled(true),
    });
    return () => run.stop();
  }, [raw, reduceMotion]);

  return { ink, settled };
}

const GONE = { opacity: 0, transition: { duration: 0.15 } };

function ShapeMark({
  shape,
  raw,
  uid,
  dim,
}: {
  shape: SketchShape;
  raw?: Point[];
  uid: string;
  dim: boolean;
}) {
  const { kind, x, y, w, h } = shape;
  const outline = useMemo(
    () => outlineOf({ kind, x, y, w, h }),
    [kind, x, y, w, h]
  );
  const target = useMemo(
    () => (raw ? align(resample(outline, SAMPLES + 1), raw) : outline),
    [outline, raw]
  );
  const { ink, settled } = useMorph(raw, target);
  const d = `${linePath(outline)}Z`;

  return (
    <motion.g
      animate={{ opacity: dim ? 0.35 : 1 }}
      className={KINDS[kind].color}
      exit={GONE}
      initial={false}
    >
      {FILL_STEPS.map((step) => (
        <motion.path
          animate={{ opacity: 0.45 }}
          d={d}
          fill={`url(#${uid}-${kind}-${step})`}
          initial={{ opacity: 0 }}
          key={step}
          transition={{ duration: 0.18, delay: 0.28 + step * 0.1 }}
        />
      ))}
      {settled ? (
        <path
          className="fill-none stroke-current"
          d={d}
          strokeLinejoin="round"
          strokeWidth={2}
        />
      ) : (
        <path className="fill-current" ref={ink} />
      )}
    </motion.g>
  );
}

function LinkMark({
  ends,
  raw,
  dim,
}: {
  ends: [Point, Point];
  raw?: Point[];
  dim: boolean;
}) {
  const [from, to] = ends;
  const target = useMemo(() => resample([from, to]), [from, to]);
  const { ink, settled } = useMorph(raw, target);
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const wing = (turn: number): Point => [
    to[0] - Math.cos(angle + turn) * 9,
    to[1] - Math.sin(angle + turn) * 9,
  ];

  return (
    <motion.g
      animate={{ opacity: dim ? 0.5 : 1 }}
      className="text-zinc-500 dark:text-zinc-400"
      exit={GONE}
      initial={false}
    >
      {settled ? (
        <path
          className="fill-none stroke-current"
          d={linePath([from, to])}
          strokeLinecap="round"
          strokeWidth={2}
        />
      ) : (
        <path className="fill-current" ref={ink} />
      )}
      <motion.path
        animate={{ opacity: 1, pathLength: 1 }}
        className="fill-none stroke-current"
        d={linePath([wing(0.55), to, wing(-0.55)])}
        initial={{ opacity: 0, pathLength: 0 }}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        transition={{ duration: 0.22, delay: 0.3, ease: EASE_OUT }}
      />
    </motion.g>
  );
}

function InkMark({ ink }: { ink: Ink }) {
  const { points, straight } = ink;
  const target = useMemo(
    () => (straight ? resample([points[0], points.at(-1) as Point]) : points),
    [points, straight]
  );
  const { ink: path, settled } = useMorph(
    straight ? points : undefined,
    target
  );
  return (
    <motion.g className="text-zinc-800 dark:text-zinc-200" exit={GONE}>
      {settled ? (
        <path
          className="fill-current"
          d={inkPath(target, straight ? 2.2 : 4, straight ? 0 : 0.5)}
        />
      ) : (
        <path className="fill-current" ref={path} />
      )}
    </motion.g>
  );
}

/** The name in the middle of a shape, and the field that changes it. */
function ShapeLabel({
  shape,
  built,
  editing,
  onEdit,
  onName,
}: {
  shape: SketchShape;
  /** Small, on the map: it opens the shape's screen instead of naming it. */
  built: boolean;
  editing: boolean;
  onEdit: () => void;
  onName: (label: string) => void;
}) {
  const place = {
    left: shape.x,
    top: shape.y,
    width: shape.w,
    height: shape.h,
  };
  if (editing) {
    return (
      <input
        aria-label="Shape name"
        autoComplete="off"
        className="absolute bg-transparent px-1 text-center font-medium text-[13px] text-zinc-900 outline-hidden dark:text-zinc-100 [@media(pointer:coarse)]:text-base"
        defaultValue={shape.label}
        maxLength={24}
        onBlur={(e) => onName(e.target.value.trim())}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === "Escape") {
            e.currentTarget.blur();
          }
        }}
        ref={(el) => el?.focus()}
        style={place}
      />
    );
  }
  return (
    <button
      aria-label={
        built
          ? `Go to ${shape.label || `the ${KINDS[shape.kind].name}`}`
          : `Name the ${KINDS[shape.kind].name}${shape.label ? `, ${shape.label}` : ""}`
      }
      className={cn(
        built ? "cursor-pointer" : "pointer-events-none",
        "absolute flex items-center justify-center rounded-xl text-center font-medium text-[12px] text-zinc-900 leading-4 outline-hidden focus-visible:ring-2 focus-visible:ring-zinc-400/60 sm:text-[13px] dark:text-zinc-100"
      )}
      onClick={onEdit}
      style={place}
      type="button"
    >
      {shape.label ? (
        <span
          className={cn(
            "rounded-md bg-white/85 px-1 py-0.5 transition-opacity duration-200 sm:px-1.5 dark:bg-zinc-900/85",
            built && "opacity-0"
          )}
        >
          {shape.label}
        </span>
      ) : null}
    </button>
  );
}

function Tool({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-label={label}
      className="flex size-9 shrink-0 items-center justify-center rounded-full text-zinc-500 outline-hidden transition-[background-color,color,opacity] duration-150 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400/60 disabled:pointer-events-none disabled:opacity-35 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
      disabled={disabled}
      onClick={onClick}
      title={label}
      type="button"
    >
      {children}
    </button>
  );
}
