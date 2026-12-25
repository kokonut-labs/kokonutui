"use client";

/**
 * @author: @dorianbaffier
 * @description: Break Glass Button
 * @version: 1.0.0
 * @date: 2026-12-22
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, LoaderCircle, OctagonPause } from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface BreakGlassButtonProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  title?: string;
  description?: string;
  label?: string;
  runningLabel?: string;
  doneLabel?: string;
  icon?: ReactNode;
  /** Taps it takes to get through the glass. */
  taps?: number;
  /** Seconds the button stays live before a new pane slides in. */
  liveFor?: number;
  /** Runs when the button under the glass is pressed. Return a promise to show progress. */
  onAction?: () => void | Promise<void>;
  className?: string;
}

type Phase = "sealed" | "open" | "running" | "done";
type Point = [number, number];

const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
// Room around the card for glass that flies out and falls past it.
const BLEED = { x: 70, top: 40, bottom: 190 };
const PANE_RADIUS = 18;
const GRAVITY = 2300;
const PERSPECTIVE = 620;
// A crack crosses the pane in about this long, in ms.
const CRACK_MS = 110;
const GLAZE_MS = 460;
// The button ignores presses while the glass is still coming down, so one tap
// too many can't fire it.
const ARM_DELAY = 480;
const DEMO_RUN_MS = 1300;

// ---------------------------------------------------------------------------
// Fracture
// ---------------------------------------------------------------------------

const between = (a: number, b: number) => a + Math.random() * (b - a);

function area(polygon: Point[]) {
  let sum = 0;
  for (let i = 0; i < polygon.length; i++) {
    const [ax, ay] = polygon[i];
    const [bx, by] = polygon[(i + 1) % polygon.length];
    sum += ax * by - bx * ay;
  }
  return sum / 2;
}

function middle(polygon: Point[]): Point {
  let x = 0;
  let y = 0;
  for (const p of polygon) {
    x += p[0];
    y += p[1];
  }
  return [x / polygon.length, y / polygon.length];
}

function roundedRect(w: number, h: number, r: number): Point[] {
  const points: Point[] = [];
  const corners: [number, number, number][] = [
    [w - r, r, -90],
    [w - r, h - r, 0],
    [r, h - r, 90],
    [r, r, 180],
  ];
  for (const [cx, cy, from] of corners) {
    for (let i = 0; i <= 6; i++) {
      const a = ((from + i * 15) * Math.PI) / 180;
      points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return points;
}

/** The part of `subject` inside a convex, clockwise-on-screen `cell`. */
function clip(subject: Point[], cell: Point[]): Point[] {
  let out = subject;
  for (let i = 0; i < cell.length && out.length > 2; i++) {
    const [ax, ay] = cell[i];
    const [bx, by] = cell[(i + 1) % cell.length];
    const side = (p: Point) =>
      (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax);
    const kept: Point[] = [];
    for (let j = 0; j < out.length; j++) {
      const p = out[j];
      const q = out[(j + 1) % out.length];
      const sp = side(p);
      const sq = side(q);
      if (sp >= 0) {
        kept.push(p);
      }
      if (sp >= 0 !== sq >= 0) {
        const t = sp / (sp - sq);
        kept.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    out = kept;
  }
  return out;
}

/**
 * The web a blow leaves: cracks run out from the point, and each wedge
 * between two of them snaps across at its own distances.
 */
function web([x, y]: Point, reach: number): Point[][] {
  const rays = 11 + Math.floor(Math.random() * 4);
  const start = Math.random() * Math.PI * 2;
  const step = (Math.PI * 2) / rays;
  const angles = Array.from(
    { length: rays },
    (_, i) => start + step * (i + between(-0.32, 0.32))
  );
  const at = (angle: number, r: number): Point => [
    x + Math.cos(angle) * r,
    y + Math.sin(angle) * r,
  ];
  const cells: Point[][] = [];
  for (let i = 0; i < rays; i++) {
    const a = angles[i];
    const b = i === rays - 1 ? angles[0] + Math.PI * 2 : angles[i + 1];
    let inner = 0;
    let r = between(5, 11);
    while (inner < reach) {
      const last = r > reach;
      const outer = last ? 4000 : r;
      const lean = last ? 1 : between(0.86, 1.14);
      cells.push(
        inner === 0
          ? [[x, y], at(a, outer), at(b, outer * lean)]
          : [at(a, inner), at(a, outer), at(b, outer * lean), at(b, inner)]
      );
      if (last) {
        break;
      }
      inner = outer * Math.min(1, lean) * 0.999;
      r = outer * between(1.7, 2.7);
    }
  }
  return cells;
}

interface Shard {
  points: Point[];
  /** How much of the sky this piece catches, 0 to 1. */
  tone: number;
}

const shard = (points: Point[]): Shard => ({ points, tone: Math.random() });

/** New cracks stop at old ones, so only nearby pieces break again. */
function strike(shards: Shard[], hit: Point, reach: number): Shard[] {
  const cells = web(hit, reach);
  const out: Shard[] = [];
  for (const piece of shards) {
    const near = piece.points.some(
      ([px, py]) => Math.hypot(px - hit[0], py - hit[1]) < reach
    );
    if (!(near || shards.length === 1)) {
      out.push(piece);
      continue;
    }
    for (const cell of cells) {
      const part = clip(piece.points, cell);
      if (part.length > 2 && Math.abs(area(part)) > 5) {
        out.push(shard(part));
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------

/** A piece in the air. Points are around its own middle. */
interface Falling {
  points: Point[];
  tone: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  axis: [number, number, number];
  angle: number;
  turn: number;
  /** Seconds it hangs on before it goes. */
  hold: number;
}

function trace(ctx: CanvasRenderingContext2D, points: Point[]) {
  ctx.beginPath();
  points.forEach(([x, y], i) => {
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.closePath();
}

/** Turns a point around the piece's own axis. */
function turned(
  [px, py]: Point,
  pz: number,
  [ux, uy, uz]: [number, number, number],
  angle: number
): [number, number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const dot = (px * ux + py * uy + pz * uz) * (1 - c);
  return [
    px * c + (uy * pz - uz * py) * s + ux * dot,
    py * c + (uz * px - ux * pz) * s + uy * dot,
    pz * c + (ux * py - uy * px) * s + uz * dot,
  ];
}

function drawFalling(ctx: CanvasRenderingContext2D, f: Falling, fade: number) {
  const face: Point[] = [];
  const back: Point[] = [];
  for (const point of f.points) {
    for (const [side, into] of [
      [0, face],
      [-3, back],
    ] as const) {
      const [x, y, z] = turned(point, side, f.axis, f.angle);
      const near = PERSPECTIVE / (PERSPECTIVE - Math.min(z + f.z, 400));
      into.push([f.x + x * near, f.y + y * near]);
    }
  }
  const normal = turned([0, 0], 1, f.axis, f.angle);
  // The flash when a piece turns through the light.
  const facing = Math.abs(
    normal[0] * -0.42 + normal[1] * -0.55 + normal[2] * 0.72
  );
  const flash = facing ** 14;
  ctx.globalAlpha = fade;
  ctx.lineJoin = "round";
  // The thick green edge glass has when you look into its side.
  trace(ctx, back);
  ctx.strokeStyle = "rgba(74, 122, 116, 0.5)";
  ctx.lineWidth = 1.2;
  ctx.stroke();
  trace(ctx, face);
  ctx.fillStyle = `rgba(214, 230, 234, ${0.2 + f.tone * 0.12 + flash * 0.65})`;
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.55 + flash * 0.45})`;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** The light on an unbroken pane: two slanted bands and a bright rim. */
function drawPane(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sweep: number
) {
  const outline = roundedRect(w, h, PANE_RADIUS);
  ctx.save();
  trace(ctx, outline);
  ctx.clip();
  ctx.fillStyle = "rgba(226, 240, 244, 0.13)";
  ctx.fillRect(0, 0, w, h);
  const band = (from: number, wide: number, strength: number) => {
    const lean = h * 0.55;
    const light = ctx.createLinearGradient(0, 0, 0, h);
    light.addColorStop(0, `rgba(255, 255, 255, ${strength})`);
    light.addColorStop(1, `rgba(255, 255, 255, ${strength * 0.25})`);
    ctx.fillStyle = light;
    trace(ctx, [
      [from + lean, 0],
      [from + wide + lean, 0],
      [from + wide - lean * 0.2, h],
      [from - lean * 0.2, h],
    ]);
    ctx.fill();
  };
  band(w * 0.06, w * 0.17, 0.3);
  band(w * 0.27, w * 0.035, 0.24);
  if (sweep > 0 && sweep < 1) {
    band(-w * 0.4 + sweep * w * 1.5, w * 0.16, 0.42 * Math.sin(sweep * 3.14));
  }
  ctx.restore();
  // A pane is a few mm thick: a dark green edge, then the light on its bevel.
  trace(ctx, roundedRect(w, h, PANE_RADIUS));
  ctx.strokeStyle = "rgba(52, 92, 88, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.save();
  ctx.translate(1.5, 1.5);
  trace(ctx, roundedRect(w - 3, h - 3, PANE_RADIUS - 1.5));
  const rim = ctx.createLinearGradient(0, 0, w * 0.4, h);
  rim.addColorStop(0, "rgba(255, 255, 255, 0.9)");
  rim.addColorStop(0.45, "rgba(255, 255, 255, 0.25)");
  rim.addColorStop(1, "rgba(255, 255, 255, 0.6)");
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.restore();
}

function drawCracks(ctx: CanvasRenderingContext2D, shards: Shard[]) {
  ctx.lineJoin = "round";
  for (const piece of shards) {
    trace(ctx, piece.points);
    // Each piece sits at its own slight angle, so each catches the light
    // differently.
    ctx.fillStyle =
      piece.tone > 0.5
        ? `rgba(255, 255, 255, ${(piece.tone - 0.5) * 0.34})`
        : `rgba(20, 40, 44, ${(0.5 - piece.tone) * 0.2})`;
    ctx.fill();
  }
  // The gap: dark on one side, lit on the other.
  ctx.save();
  ctx.translate(0.8, 0.9);
  ctx.strokeStyle = "rgba(16, 32, 36, 0.32)";
  ctx.lineWidth = 0.9;
  for (const piece of shards) {
    trace(ctx, piece.points);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
  ctx.lineWidth = 0.75;
  for (const piece of shards) {
    trace(ctx, piece.points);
    ctx.stroke();
  }
}

function drawCrush(ctx: CanvasRenderingContext2D, [x, y]: Point) {
  const powder = ctx.createRadialGradient(x, y, 0, x, y, 15);
  powder.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  powder.addColorStop(0.35, "rgba(255, 255, 255, 0.45)");
  powder.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = powder;
  ctx.fillRect(x - 15, y - 15, 30, 30);
}

function letGo(piece: Shard, hit: Point, shove: number): Falling {
  const [cx, cy] = middle(piece.points);
  const dx = cx - hit[0];
  const dy = cy - hit[1];
  const far = Math.hypot(dx, dy);
  const punch = shove * Math.exp(-far / 90);
  const axis: [number, number, number] = [
    between(-1, 1),
    between(-1, 1),
    between(-0.35, 0.35),
  ];
  const size = Math.hypot(...axis) || 1;
  return {
    points: piece.points.map(([x, y]) => [x - cx, y - cy]),
    tone: piece.tone,
    x: cx,
    y: cy,
    z: 0,
    vx: (dx / (far + 12)) * punch + between(-28, 28),
    vy: (dy / (far + 12)) * punch * 0.7 - punch * 0.25 + between(-30, 10),
    vz: punch * between(0.4, 1.5),
    axis: axis.map((v) => v / size) as [number, number, number],
    angle: 0,
    turn: between(2.5, 9) * (Math.random() < 0.5 ? -1 : 1),
    // The blow lands first, then the rest loses its grip and follows.
    hold: far / 900 + Math.random() * 0.05,
  };
}

const powderShard = (hit: Point): Falling => {
  const r = between(0.8, 2.4);
  const piece = letGo(
    {
      tone: Math.random(),
      points: [
        [hit[0] + between(-20, 20), hit[1] + between(-20, 20)],
        [hit[0] + r, hit[1]],
        [hit[0], hit[1] + r],
      ],
    },
    hit,
    520
  );
  piece.points = [
    [-r, -r],
    [r, -r * 0.4],
    [0, r],
  ];
  return piece;
};

// A frame's time can be a little before the tap it follows.
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

interface Glass {
  hit: (at: Point | null, last: boolean) => void;
  /** Drops the slivers still stuck in the frame. */
  shake: () => void;
  glaze: () => void;
  destroy: () => void;
}

/** Calls back when the window moves to a screen with another pixel ratio. */
function watchPixelRatio(onChange: () => void) {
  let query: MediaQueryList | null = null;
  const changed = () => {
    watch();
    onChange();
  };
  const watch = () => {
    query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    query.addEventListener("change", changed, { once: true });
  };
  watch();
  return () => query?.removeEventListener("change", changed);
}

function createGlass(
  canvas: HTMLCanvasElement,
  root: HTMLElement,
  frameEl: HTMLElement
): Glass | null {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w = 0;
  let h = 0;
  let left = 0;
  let top = 0;
  let full = 0;
  let shards: Shard[] = [];
  let before: Shard[] = [];
  let hits: Point[] = [];
  let falling: Falling[] = [];
  let stuck: Shard[] = [];
  let whole = true;
  let hitAt = -1e9;
  let glazeAt = -1e9;
  let gonAt = -1e9;
  let raf = 0;
  let last = 0;

  const moveOn = (dt: number) => {
    for (const f of falling) {
      if (f.hold > 0) {
        f.hold -= dt;
        continue;
      }
      f.vy += GRAVITY * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.z += f.vz * dt;
      f.angle += f.turn * dt;
    }
    falling = falling.filter((f) => f.y < full - top + 40);
  };

  const paintWhole = (now: number) => {
    const t = still ? 1 : clamp01((now - glazeAt) / GLAZE_MS);
    const eased = 1 - (1 - t) ** 4;
    const sweep = still ? 1 : (now - glazeAt - GLAZE_MS * 0.55) / 700;
    ctx.save();
    if (t < 1) {
      trace(ctx, roundedRect(w, h, PANE_RADIUS));
      ctx.clip();
      ctx.translate(0, -(1 - eased) * (h + 8));
    }
    drawPane(ctx, w, h, sweep);
    ctx.restore();
    return sweep < 1;
  };

  const paintCracked = (now: number) => {
    drawPane(ctx, w, h, 0);
    const t = still ? 1 : clamp01((now - hitAt) / CRACK_MS);
    if (t < 1 && hits.length > 0) {
      const [x, y] = hits.at(-1) as Point;
      drawCracks(ctx, before);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 12 + t * Math.hypot(w, h), 0, Math.PI * 2);
      ctx.clip();
      drawCracks(ctx, shards);
      ctx.restore();
    } else {
      drawCracks(ctx, shards);
    }
    for (const p of hits) {
      drawCrush(ctx, p);
    }
    return t < 1;
  };

  const paint = (now: number) => {
    const dpr = canvas.width / canvas.clientWidth || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    ctx.translate(left, top);
    let busy = false;
    if (whole) {
      busy = paintWhole(now);
    } else if (shards.length > 0) {
      busy = paintCracked(now);
    }
    if (stuck.length > 0) {
      drawCracks(ctx, stuck);
    }
    const quiet = still ? Math.max(0, 1 - (now - gonAt) / 220) : 1;
    if (still && quiet === 0) {
      falling = [];
    }
    for (const f of falling) {
      const low = (full - top - f.y) / 130;
      drawFalling(ctx, f, Math.min(1, Math.max(0, low)) * quiet);
    }
    return busy || falling.length > 0;
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min((now - (last || now - 16)) / 1000, 1 / 30);
    last = now;
    if (!still) {
      moveOn(dt);
    }
    if (paint(now)) {
      raf = requestAnimationFrame(frame);
    } else {
      last = 0;
    }
  };
  const wake = () => {
    if (!raf) {
      raf = requestAnimationFrame(frame);
    }
  };

  const measure = () => {
    const outer = root.getBoundingClientRect();
    const inner = frameEl.getBoundingClientRect();
    if (inner.width < 2) {
      return;
    }
    const resized = Math.abs(inner.width - w) > 1;
    w = inner.width;
    h = inner.height;
    // As far past the sides as the page allows without scrolling sideways.
    const page = document.documentElement.clientWidth;
    const side = Math.floor(
      Math.max(0, Math.min(BLEED.x, outer.left, page - outer.right))
    );
    if (canvas.parentElement) {
      canvas.parentElement.style.left = `${-side}px`;
      canvas.parentElement.style.right = `${-side}px`;
    }
    left = inner.left - outer.left + side;
    top = inner.top - outer.top + BLEED.top;
    full = outer.height + BLEED.top + BLEED.bottom;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round((outer.width + side * 2) * dpr);
    canvas.height = Math.round(full * dpr);
    // Cracks are drawn for one size of pane, so a new size starts clean.
    if (whole || (resized && shards.length > 0)) {
      shards = [shard(roundedRect(w, h, PANE_RADIUS))];
      before = [];
      hits = [];
    }
    paint(performance.now());
  };
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(root);
  const unwatchRatio = watchPixelRatio(measure);
  window.addEventListener("resize", measure);

  return {
    hit: (at, final) => {
      const now = performance.now();
      const point: Point = at
        ? [at[0], at[1]]
        : [w * between(0.32, 0.68), h * between(0.34, 0.66)];
      before = whole ? [] : shards;
      shards = strike(shards, point, whole ? 240 : 84);
      hits.push(point);
      whole = false;
      hitAt = now;
      if (final) {
        // A few slivers stay in the putty along the edge.
        stuck = shards.filter((s) => {
          const [x, y] = middle(s.points);
          const rim = Math.min(x, y, w - x, h - y);
          return rim < 9 && Math.abs(area(s.points)) < 420;
        });
        const kept = new Set(stuck);
        falling = [
          ...shards
            .filter((s) => !kept.has(s))
            .map((s) => letGo(s, point, 560)),
          ...Array.from({ length: still ? 0 : 34 }, () => powderShard(point)),
        ];
        shards = [];
        hits = [];
        gonAt = now;
      }
      wake();
    },
    shake: () => {
      falling.push(...stuck.map((s) => letGo(s, [w / 2, h / 2], 60)));
      stuck = [];
      gonAt = performance.now();
      wake();
    },
    glaze: () => {
      shards = [shard(roundedRect(w, h, PANE_RADIUS))];
      falling.push(...stuck.map((s) => letGo(s, [w / 2, h / 2], 60)));
      stuck = [];
      hits = [];
      whole = true;
      glazeAt = performance.now();
      gonAt = glazeAt;
      wake();
    },
    destroy: () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      unwatchRatio();
      window.removeEventListener("resize", measure);
    },
  };
}

// ---------------------------------------------------------------------------
// The button
// ---------------------------------------------------------------------------

function hintFor(phase: Phase, left: number, seconds: number) {
  if (phase === "sealed") {
    return left === 1 ? "One more tap" : `Tap the glass ${left} times`;
  }
  if (phase === "open") {
    return `Live for ${seconds}s`;
  }
  return phase === "running" ? "Working" : "Done";
}

export default function BreakGlassButton({
  title = "Pause all payments",
  description = "Stops every charge in all regions until someone turns it back on.",
  label = "Pause payments",
  runningLabel = "Pausing",
  doneLabel = "Payments paused",
  icon = <OctagonPause aria-hidden="true" className="size-5" />,
  taps = 3,
  liveFor = 8,
  onAction,
  className,
  ref,
  ...props
}: BreakGlassButtonProps) {
  const [phase, setPhase] = useState<Phase>("sealed");
  const [hits, setHits] = useState(0);
  const [seconds, setSeconds] = useState(liveFor);
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glassRef = useRef<Glass | null>(null);
  const paneRef = useRef<HTMLButtonElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const openedAt = useRef(0);
  const titleId = useId();

  useEffect(() => {
    if (!(canvasRef.current && rootRef.current && frameRef.current)) {
      return;
    }
    const glass = createGlass(
      canvasRef.current,
      rootRef.current,
      frameRef.current
    );
    glassRef.current = glass;
    return () => glass?.destroy();
  }, []);

  const reseal = useCallback(() => {
    const focused = document.activeElement;
    const inside = rootRef.current?.contains(focused) ?? false;
    glassRef.current?.glaze();
    setPhase("sealed");
    setHits(0);
    if (inside) {
      requestAnimationFrame(() => paneRef.current?.focus());
    }
  }, []);

  useEffect(() => {
    if (phase !== "open") {
      return;
    }
    setSeconds(liveFor);
    const timer = window.setInterval(() => {
      const left = liveFor - (performance.now() - openedAt.current) / 1000;
      if (left <= 0) {
        reseal();
      } else {
        setSeconds(Math.ceil(left));
      }
    }, 200);
    return () => window.clearInterval(timer);
  }, [phase, liveFor, reseal]);

  const tap = (event: MouseEvent<HTMLButtonElement>) => {
    const frame = frameRef.current;
    if (!frame || phase !== "sealed") {
      return;
    }
    const rect = frame.getBoundingClientRect();
    const next = hits + 1;
    const final = next >= taps;
    // Keyboard clicks have no position, so the glass picks a spot.
    const at: Point | null =
      event.detail === 0
        ? null
        : [event.clientX - rect.left, event.clientY - rect.top];
    glassRef.current?.hit(at, final);
    setHits(next);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const push = final ? 3.5 : 2;
      frame.animate(
        [
          { transform: `translate(0, ${push}px)` },
          { transform: `translate(${-push * 0.5}px, ${-push * 0.5}px)` },
          { transform: `translate(${push * 0.3}px, 0)` },
          { transform: "translate(0, 0)" },
        ],
        { duration: 190, easing: EASE_OUT }
      );
    }
    if (final) {
      openedAt.current = performance.now();
      setPhase("open");
      requestAnimationFrame(() =>
        actionRef.current?.focus({ preventScroll: true })
      );
    }
  };

  const run = async () => {
    if (phase !== "open" || performance.now() - openedAt.current < ARM_DELAY) {
      return;
    }
    glassRef.current?.shake();
    setPhase("running");
    try {
      await (onAction
        ? onAction()
        : new Promise((resolve) => setTimeout(resolve, DEMO_RUN_MS)));
      setPhase("done");
    } catch {
      // It didn't go through: live again for a retry, then it reseals.
      openedAt.current = performance.now();
      setPhase("open");
    }
  };

  // Holding Enter would tap through the glass and press the button in one go.
  const ignoreRepeat = (event: KeyboardEvent) => {
    if (event.repeat) {
      event.preventDefault();
    }
  };

  const sealed = phase === "sealed";
  const down = phase === "running" || phase === "done";
  const text = { running: runningLabel, done: doneLabel }[phase as string];

  return (
    <div
      {...props}
      className={cn(
        "relative isolate w-full max-w-[22rem] select-none rounded-[28px] border border-zinc-200 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900",
        className
      )}
      ref={rootRef}
    >
      <div className="px-3 pt-3 pb-4">
        <h3
          className="font-medium text-[15px] text-zinc-900 dark:text-zinc-100"
          id={titleId}
        >
          {title}
        </h3>
        <p className="mt-1 text-pretty text-sm text-zinc-600 leading-relaxed dark:text-zinc-400">
          {description}
        </p>
      </div>

      {/* The box the button sits in, and the frame that holds the glass. */}
      <div
        className="relative h-40 rounded-[18px] bg-zinc-800 p-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.55)] dark:bg-black"
        ref={frameRef}
      >
        <button
          className={cn(
            "group/action relative block size-full rounded-xl bg-red-900 outline-none",
            "focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-800"
          )}
          data-down={down || undefined}
          disabled={down}
          inert={sealed}
          onClick={run}
          onKeyDown={ignoreRepeat}
          ref={actionRef}
          type="button"
        >
          {/* The cap travels down onto its base when pressed, and stays down
              while the action runs. */}
          <span
            className={cn(
              "absolute inset-0 flex items-center justify-center gap-2.5 rounded-xl bg-red-600 font-semibold text-[17px] text-white tracking-tight",
              "shadow-[inset_0_1px_0_rgba(255,255,255,0.35),inset_0_-1px_0_rgba(0,0,0,0.12)]",
              "-translate-y-[7px] transition-[translate,background-color] duration-150 ease-out",
              "group-enabled/action:group-active/action:-translate-y-px group-enabled/action:group-hover/action:bg-red-500",
              "group-data-down/action:-translate-y-px",
              phase === "done" && "bg-red-700"
            )}
          >
            <span className="relative flex size-5 items-center justify-center">
              <ActionIcon icon={icon} phase={phase} />
            </span>
            {text ?? label}
          </span>
        </button>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute z-10"
        style={{ inset: `${-BLEED.top}px 0 ${-BLEED.bottom}px` }}
      >
        <canvas className="block size-full" ref={canvasRef} />
      </div>
      {sealed ? (
        <button
          aria-describedby={titleId}
          aria-label={`Break the glass, ${taps - hits} ${taps - hits === 1 ? "tap" : "taps"} left`}
          className="absolute inset-x-2.5 bottom-[52px] z-20 h-40 cursor-pointer touch-manipulation rounded-[18px] outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-900"
          onClick={tap}
          onKeyDown={ignoreRepeat}
          ref={paneRef}
          type="button"
        />
      ) : null}

      <div className="flex h-[42px] items-end justify-between px-3 pb-1.5 text-[13px]">
        <span
          aria-live="polite"
          className="text-zinc-600 tabular-nums dark:text-zinc-400"
        >
          {hintFor(phase, taps - hits, seconds)}
        </span>
        {phase === "done" ? (
          <button
            className="-mr-1.5 rounded-md px-1.5 font-medium text-zinc-900 outline-none transition-colors duration-150 hover:text-zinc-600 focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-zinc-100 dark:hover:text-zinc-300"
            onClick={reseal}
            type="button"
          >
            Fit new glass
          </button>
        ) : (
          <Taps hits={hits} live={!sealed} taps={taps} />
        )}
      </div>
    </div>
  );
}

function ActionIcon({ phase, icon }: { phase: Phase; icon: ReactNode }) {
  if (phase === "running") {
    return <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />;
  }
  return phase === "done" ? (
    <Check aria-hidden="true" className="size-5" strokeWidth={2.5} />
  ) : (
    icon
  );
}

/** One tick per tap, filled as the glass gives. */
function Taps({
  taps,
  hits,
  live,
}: {
  taps: number;
  hits: number;
  live: boolean;
}) {
  return (
    <span aria-hidden="true" className="flex h-5 items-center gap-1">
      {Array.from({ length: taps }, (_, i) => (
        <span
          className={cn(
            "h-1.5 w-4 rounded-full transition-colors duration-200",
            i < hits
              ? "bg-red-600 dark:bg-red-500"
              : "bg-zinc-200 dark:bg-zinc-700",
            live && "animate-pulse motion-reduce:animate-none"
          )}
          // biome-ignore lint/suspicious/noArrayIndexKey: ticks never reorder.
          key={i}
        />
      ))}
    </span>
  );
}
