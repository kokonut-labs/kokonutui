"use client";

/**
 * @author: @dorianbaffier
 * @description: Patch Cable
 * @version: 1.0.0
 * @date: 2026-12-22
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface PatchSource {
  id: string;
  name: string;
  /** What this app sends, such as "New payment". */
  detail: string;
  icon: ReactNode;
  /** Cable color. */
  color: string;
}

export interface PatchTarget {
  id: string;
  name: string;
  /** Where it lands, such as "#sales". */
  detail: string;
  icon: ReactNode;
}

/** Source id to target id. A source with no cable plugged in is left out. */
export type Patches = Record<string, string>;

export interface PatchCableProps
  extends Omit<
    ComponentProps<"div">,
    "children" | "onPointerMove" | "defaultValue" | "onChange"
  > {
  sources?: PatchSource[];
  targets?: PatchTarget[];
  defaultValue?: Patches;
  onChange?: (patches: Patches) => void;
  className?: string;
}

// ---------------------------------------------------------------------------
// Cable physics
// ---------------------------------------------------------------------------

interface Vec {
  x: number;
  y: number;
}

const POINTS = 20;
const GRAVITY = 2600;
const PASSES = 14;
const STEP = 1 / 120;
// The plug from cable end to tip, and to the middle of the grip.
const PLUG = 48;
const GRIP = 13;
// Cable left out when nothing is plugged in; the rest reels in.
const STUB = 9;
// How close the tip has to be for the socket to take it.
const REACH = 46;
// How far in front of the hole a held plug waits.
const HOVER = 7;
// How deep the tip goes in.
const DEPTH = 21;

interface Cable {
  id: string;
  from: Vec;
  points: Vec[];
  old: Vec[];
  length: number;
  /** Plug pose: where the cable enters it, and which way it points. */
  tail: Vec;
  angle: number;
  spin: number;
  /** Where the pointer holds the grip, or null. */
  hand: Vec | null;
  handOld: Vec;
  socket: string | null;
  /** The socket a held plug is lined up with. */
  aim: string | null;
}

const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

function makeCable(id: string): Cable {
  const zero = () => ({ x: 0, y: 0 });
  return {
    id,
    from: zero(),
    points: Array.from({ length: POINTS }, zero),
    old: Array.from({ length: POINTS }, zero),
    length: STUB,
    tail: zero(),
    angle: Math.PI / 2,
    spin: 0,
    hand: null,
    handOld: zero(),
    socket: null,
    aim: null,
  };
}

/** Where the plug wants to be, or null when it just hangs. */
function plugGoal(c: Cable, sockets: Map<string, Vec>) {
  const plugged = c.socket ? sockets.get(c.socket) : undefined;
  if (plugged) {
    return { x: plugged.x + DEPTH - PLUG, y: plugged.y, angle: 0, pull: 34 };
  }
  if (!c.hand) {
    return null;
  }
  const aimed = c.aim ? sockets.get(c.aim) : undefined;
  if (aimed) {
    return { x: aimed.x - HOVER - PLUG, y: aimed.y, angle: 0, pull: 24 };
  }
  // A carried plug trails a little behind the hand.
  const sway = Math.max(
    -0.7,
    Math.min(0.7, (c.hand.y - c.handOld.y) * 0.05 + 0.12)
  );
  return {
    x: c.hand.x - Math.cos(sway) * GRIP,
    y: c.hand.y - Math.sin(sway) * GRIP,
    angle: sway,
    pull: 46,
  };
}

function restLength(c: Cable, held: boolean) {
  const span = distance(c.from, c.tail);
  return held ? span * 1.14 + 22 : STUB;
}

function movePoints(c: Cable, dt: number) {
  for (let i = 2; i < POINTS; i++) {
    const p = c.points[i];
    const o = c.old[i];
    const vx = (p.x - o.x) * 0.985;
    const vy = (p.y - o.y) * 0.985;
    o.x = p.x;
    o.y = p.y;
    p.x += vx;
    p.y += vy + GRAVITY * dt * dt;
  }
}

function tighten(c: Cable, held: boolean) {
  const rest = c.length / (POINTS - 1);
  const pts = c.points;
  for (let pass = 0; pass < PASSES; pass++) {
    // The cable leaves its box straight, so the first bit is fixed too.
    pts[0].x = c.from.x;
    pts[0].y = c.from.y;
    pts[1].x = c.from.x + Math.min(rest, 5);
    pts[1].y = c.from.y;
    if (held) {
      pts[POINTS - 1].x = c.tail.x;
      pts[POINTS - 1].y = c.tail.y;
    }
    for (let i = 1; i < POINTS - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const d = Math.max(0.001, distance(a, b));
      const off = (d - rest) / d;
      // The plug is the heavy end: it moves the cable more than the cable
      // moves it.
      const share = i === POINTS - 2 ? 0.85 : 0.5;
      const ka = i === 1 ? 0 : share;
      const kb = i === 1 ? 1 : 1 - share;
      a.x += (b.x - a.x) * off * ka;
      a.y += (b.y - a.y) * off * ka;
      b.x -= (b.x - a.x) * off * kb;
      b.y -= (b.y - a.y) * off * kb;
    }
    // A cable resists sharp bends.
    for (let i = 1; i < POINTS - 1; i++) {
      const a = pts[i - 1];
      const p = pts[i];
      const b = pts[i + 1];
      if (i > 1) {
        p.x += ((a.x + b.x) / 2 - p.x) * 0.06;
        p.y += ((a.y + b.y) / 2 - p.y) * 0.06;
      }
    }
  }
}

/**
 * No point can be further from the box than the cable paid out to it. This
 * keeps a short cable from stretching under the weight of its plug.
 */
function leash(c: Cable) {
  const rest = c.length / (POINTS - 1);
  for (let i = 2; i < POINTS; i++) {
    const p = c.points[i];
    const d = distance(p, c.from);
    const most = i * rest + 3;
    if (d > most) {
      p.x = c.from.x + ((p.x - c.from.x) / d) * most;
      p.y = c.from.y + ((p.y - c.from.y) / d) * most;
    }
  }
}

function stepCable(c: Cable, sockets: Map<string, Vec>, dt: number) {
  const goal = plugGoal(c, sockets);
  const held = goal !== null;
  const want = restLength(c, held);
  // Paying out is quick; the reel winds back at its own speed.
  const rate = want > c.length ? 26 : 7;
  c.length += (want - c.length) * Math.min(1, rate * dt);
  if (goal) {
    const ease = 1 - Math.exp(-goal.pull * dt);
    c.tail.x += (goal.x - c.tail.x) * ease;
    c.tail.y += (goal.y - c.tail.y) * ease;
  }
  movePoints(c, dt);
  tighten(c, held);
  if (!held) {
    leash(c);
  }
  const end = c.points[POINTS - 1];
  if (!goal) {
    c.tail.x = end.x;
    c.tail.y = end.y;
  }
  // Loose, the plug points wherever the cable swings it.
  const before = c.points[POINTS - 5];
  const aim = goal
    ? goal.angle
    : Math.atan2(end.y - before.y, end.x - before.x);
  const turn = Math.atan2(Math.sin(aim - c.angle), Math.cos(aim - c.angle));
  c.spin += (turn * 420 - c.spin * 30) * dt;
  c.angle += c.spin * dt;
  c.handOld.x += ((c.hand?.x ?? 0) - c.handOld.x) * Math.min(1, dt * 18);
  c.handOld.y += ((c.hand?.y ?? 0) - c.handOld.y) * Math.min(1, dt * 18);
}

function energy(c: Cable) {
  let most = Math.abs(c.spin) * 0.1;
  for (let i = 2; i < POINTS; i++) {
    most = Math.max(most, distance(c.points[i], c.old[i]) * 6);
  }
  return most;
}

/** A smooth line through the points, stopping where the plug's boot starts. */
function pathOf(points: Vec[]) {
  let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const q = points[i + 1];
    d += `Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${((p.x + q.x) / 2).toFixed(1)} ${((p.y + q.y) / 2).toFixed(1)}`;
  }
  const end = points.at(-1) as Vec;
  return `${d}L${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}

interface Board {
  grab: (id: string, at: Vec) => void;
  drag: (id: string, at: Vec) => string | null;
  /** Lets go, and says which socket took the plug. */
  release: (id: string) => string | null;
  sync: (patches: Patches, instant?: boolean) => void;
  brush: (at: Vec, by: Vec) => void;
  destroy: () => void;
}

/** Carries a whole cable along when its outlet moves on the page. */
function moveBy(c: Cable, to: Vec) {
  const dx = to.x - c.from.x;
  const dy = to.y - c.from.y;
  for (const p of [...c.points, ...c.old, c.tail]) {
    p.x += dx;
    p.y += dy;
  }
  c.from = to;
}

function createBoard(root: HTMLElement, ids: string[]): Board {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cables = new Map(ids.map((id) => [id, makeCable(id)]));
  const sockets = new Map<string, Vec>();
  const drawn = new Map(
    ids.map((id) => [
      id,
      {
        paths: root.querySelectorAll<SVGPathElement>(`[data-cable="${id}"]`),
        plug: root.querySelector<HTMLElement>(`[data-plug="${id}"]`),
        shaft: root.querySelector<SVGElement>(`[data-shaft="${id}"]`),
      },
    ])
  );
  let raf = 0;
  let last = 0;
  let calm = 0;
  let carry = 0;

  const draw = () => {
    for (const c of cables.values()) {
      const parts = drawn.get(c.id);
      if (!parts?.plug) {
        continue;
      }
      const d = pathOf(c.points);
      for (const path of parts.paths) {
        path.setAttribute("d", d);
      }
      const shift = `translate(${c.tail.x.toFixed(2)}px, ${c.tail.y.toFixed(2)}px)`;
      parts.plug.style.opacity = "1";
      parts.plug.style.transform = `${shift} rotate(${c.angle.toFixed(4)}rad)`;
      // The part of the tip that's in the hole is out of sight.
      const hole = c.socket ? sockets.get(c.socket) : undefined;
      const inside = hole ? c.tail.x + PLUG - hole.x : 0;
      parts.shaft?.style.setProperty(
        "clip-path",
        `inset(-2px ${Math.max(0, inside).toFixed(1)}px -2px -2px)`
      );
    }
  };

  const settle = () => {
    for (let i = 0; i < 260; i++) {
      for (const c of cables.values()) {
        stepCable(c, sockets, STEP);
      }
    }
    draw();
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min((now - (last || now - 16)) / 1000, 1 / 24);
    last = now;
    carry += dt;
    if (carry < STEP) {
      // On a fast screen some frames come before the next step is due.
      raf = requestAnimationFrame(frame);
      return;
    }
    for (; carry >= STEP; carry -= STEP) {
      for (const c of cables.values()) {
        stepCable(c, sockets, STEP);
      }
    }
    draw();
    const most = Math.max(...Array.from(cables.values(), energy));
    calm = most < 0.35 ? calm + 1 : 0;
    if (calm < 24) {
      raf = requestAnimationFrame(frame);
    } else {
      last = 0;
    }
  };
  const wake = () => {
    calm = 0;
    if (still) {
      settle();
    } else if (!raf) {
      raf = requestAnimationFrame(frame);
    }
  };

  /** The first layout: plugged cables start in their sockets, at rest. */
  const hang = () => {
    for (const c of cables.values()) {
      const goal = plugGoal(c, sockets);
      if (goal) {
        c.tail = { x: goal.x, y: goal.y };
        c.angle = 0;
      }
      c.length = restLength(c, goal !== null);
    }
    settle();
  };

  let measured = false;
  const measure = () => {
    const box = root.getBoundingClientRect();
    if (box.width < 2) {
      return;
    }
    const middle = (el: Element): Vec => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left + r.width / 2 - box.left - root.clientLeft,
        y: r.top + r.height / 2 - box.top - root.clientTop,
      };
    };
    sockets.clear();
    for (const el of root.querySelectorAll<HTMLElement>("[data-socket]")) {
      sockets.set(el.dataset.socket ?? "", middle(el));
    }
    for (const el of root.querySelectorAll<HTMLElement>("[data-outlet]")) {
      const c = cables.get(el.dataset.outlet ?? "");
      if (!c) {
        continue;
      }
      const to = middle(el);
      moveBy(c, to);
    }
    if (measured) {
      wake();
    } else {
      measured = true;
      hang();
    }
  };

  const nearest = (tip: Vec) => {
    let best: string | null = null;
    let near = REACH;
    for (const [id, at] of sockets) {
      const d = distance(tip, at);
      if (d < near) {
        near = d;
        best = id;
      }
    }
    return best;
  };

  const observer = new ResizeObserver(measure);

  return {
    grab: (id, at) => {
      const c = cables.get(id);
      if (c) {
        c.hand = at;
        c.handOld = { ...at };
        // Let go without moving and it goes back where it was.
        c.aim = c.socket;
        c.socket = null;
        wake();
      }
    },
    drag: (id, at) => {
      const c = cables.get(id);
      if (!c) {
        return null;
      }
      c.hand = at;
      c.aim = nearest({ x: at.x + PLUG - GRIP, y: at.y });
      wake();
      return c.aim;
    },
    release: (id) => {
      const c = cables.get(id);
      if (!c) {
        return null;
      }
      const took = c.aim;
      c.hand = null;
      c.aim = null;
      c.socket = took;
      wake();
      return took;
    },
    sync: (patches) => {
      for (const c of cables.values()) {
        const next = patches[c.id] ?? null;
        if (c.socket && !next && !c.hand) {
          // Pushed out: it jumps back off the socket before it drops.
          c.old[POINTS - 1].x = c.points[POINTS - 1].x + 5;
          c.old[POINTS - 1].y = c.points[POINTS - 1].y + 2;
        }
        c.socket = next;
      }
      // Measuring wakes it, and picks up sockets that changed.
      measure();
      observer.observe(root);
    },
    brush: (at, by) => {
      if (still) {
        return;
      }
      let touched = false;
      for (const c of cables.values()) {
        for (let i = 3; i < POINTS; i++) {
          const near = Math.exp(-(distance(c.points[i], at) ** 2) / 380);
          if (near > 0.1) {
            c.old[i].x -= Math.max(-14, Math.min(14, by.x)) * near * 0.09;
            c.old[i].y -= Math.max(-14, Math.min(14, by.y)) * near * 0.09;
            touched = true;
          }
        }
      }
      if (touched) {
        wake();
      }
    },
    destroy: () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    },
  };
}

// ---------------------------------------------------------------------------
// The panel
// ---------------------------------------------------------------------------

export default function PatchCable({
  sources = SOURCES,
  targets = TARGETS,
  defaultValue = DEFAULT_PATCHES,
  onChange,
  className,
  ref,
  ...props
}: PatchCableProps) {
  const [patches, setPatches] = useState<Patches>(defaultValue);
  const [aim, setAim] = useState<{ source: string; target: string } | null>(
    null
  );
  const [held, setHeld] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const boardRef = useRef<Board | null>(null);
  const handRef = useRef<Vec>({ x: 0, y: 0 });
  const sourceIds = sources.map((source) => source.id).join("\n");
  const targetIds = targets.map((target) => target.id).join("\n");

  useEffect(() => {
    if (!rootRef.current) {
      return;
    }
    const board = createBoard(rootRef.current, sourceIds.split("\n"));
    boardRef.current = board;
    return () => {
      boardRef.current = null;
      board.destroy();
    };
  }, [sourceIds]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: new sources make a new board, and new targets move the sockets.
  useEffect(() => {
    boardRef.current?.sync(patches);
  }, [patches, sourceIds, targetIds]);

  const patch = (source: string, target: string | null) => {
    const next: Patches = {};
    for (const [from, to] of Object.entries(patches)) {
      // One plug per socket: a new one pushes the old one out.
      if (from !== source && to !== target) {
        next[from] = to;
      }
    }
    if (target) {
      next[source] = target;
    }
    setPatches(next);
    onChange?.(next);
    const from = sources.find((s) => s.id === source)?.name;
    const to = targets.find((t) => t.id === target)?.name;
    setSaid(to ? `${from} plugged into ${to}` : `${from} unplugged`);
  };

  const local = (event: ReactPointerEvent): Vec => {
    const box = rootRef.current?.getBoundingClientRect();
    return {
      x: event.clientX - (box?.left ?? 0) - 1,
      y: event.clientY - (box?.top ?? 0) - 1,
    };
  };

  const onDown = (event: ReactPointerEvent<HTMLElement>, id: string) => {
    if (held || event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setHeld(id);
    boardRef.current?.grab(id, local(event));
  };
  const onDrag = (event: ReactPointerEvent<HTMLElement>, id: string) => {
    if (held !== id) {
      return;
    }
    const target = boardRef.current?.drag(id, local(event)) ?? null;
    if (target !== (aim?.target ?? null)) {
      setAim(target ? { source: id, target } : null);
    }
  };
  const onDrop = (id: string) => {
    if (held !== id) {
      return;
    }
    const took = boardRef.current?.release(id) ?? null;
    setHeld(null);
    setAim(null);
    if (took !== (patches[id] ?? null)) {
      patch(id, took);
    }
  };

  const onKey = (event: KeyboardEvent, id: string) => {
    const at = targets.findIndex((target) => target.id === patches[id]);
    const moves: Record<string, number> = {
      ArrowDown: 1,
      ArrowRight: 1,
      ArrowUp: -1,
      ArrowLeft: -1,
    };
    if (event.key in moves) {
      event.preventDefault();
      if (targets.length === 0) {
        return;
      }
      const from = at < 0 && moves[event.key] < 0 ? 0 : at;
      const next = (from + moves[event.key] + targets.length) % targets.length;
      patch(id, targets[next].id);
    } else if (["Escape", "Backspace", "Delete"].includes(event.key)) {
      event.preventDefault();
      if (at >= 0) {
        patch(id, null);
      }
    }
  };

  const brush = (event: ReactPointerEvent) => {
    const at = local(event);
    const by = { x: at.x - handRef.current.x, y: at.y - handRef.current.y };
    handRef.current = at;
    if (!held && event.pointerType === "mouse") {
      boardRef.current?.brush(at, by);
    }
  };

  const colorOf = (target: string) => {
    if (aim?.target === target) {
      return sources.find((s) => s.id === aim.source)?.color;
    }
    return sources.find((s) => patches[s.id] === target && s.id !== held)
      ?.color;
  };

  return (
    <div
      {...props}
      className={cn(
        "relative w-full max-w-xl select-none rounded-[28px] border border-zinc-200 bg-zinc-50 p-3 pb-6 sm:p-4 sm:pb-6 dark:border-zinc-800 dark:bg-zinc-900",
        className
      )}
      onPointerMove={brush}
      ref={rootRef}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_3.75rem_minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)_minmax(0,1fr)]">
        <ul className="flex flex-col gap-3">
          {sources.map((source) => (
            <li className="relative" key={source.id}>
              <Module
                detail={source.detail}
                icon={source.icon}
                name={source.name}
              />
              {/* The grommet the cable comes out of. */}
              <span
                aria-hidden="true"
                className="absolute top-1/2 -right-[7px] h-[18px] w-2.5 -translate-y-1/2 rounded-r-[5px] bg-zinc-800 dark:bg-zinc-600"
              />
              <span
                aria-hidden="true"
                className="absolute top-1/2 -right-1.5 size-0"
                data-outlet={source.id}
              />
            </li>
          ))}
        </ul>
        <span />
        <ul className="flex flex-col gap-3">
          {targets.map((target) => {
            const from = sources.find((s) => patches[s.id] === target.id);
            const live = Boolean(from) && from?.id !== held;
            return (
              <li className="relative" key={target.id}>
                <Module
                  detail={live && from ? from.detail : target.detail}
                  icon={target.icon}
                  inset
                  name={target.name}
                />
                <Socket
                  aimed={aim?.target === target.id}
                  color={colorOf(target.id)}
                  id={target.id}
                  live={live}
                />
              </li>
            );
          })}
        </ul>
      </div>

      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {sources.map((source) => (
          <g key={source.id}>
            <path
              className="text-black/10 dark:text-black/45"
              data-cable={source.id}
              stroke="currentColor"
              strokeWidth={8}
              transform="translate(3 8)"
            />
            <path
              data-cable={source.id}
              stroke={`color-mix(in oklab, ${source.color} 62%, black)`}
              strokeWidth={7.5}
            />
            <path
              data-cable={source.id}
              stroke={source.color}
              strokeWidth={5}
              transform="translate(-0.3 -0.6)"
            />
            <path
              data-cable={source.id}
              stroke="white"
              strokeOpacity={0.42}
              strokeWidth={1.3}
              transform="translate(-0.7 -1.7)"
            />
            {/* What the app sends, running down the cable. */}
            <path
              className={cn(
                "transition-opacity duration-200 motion-reduce:hidden",
                patches[source.id] && held !== source.id
                  ? "animate-[patch-run_1.9s_cubic-bezier(0.45,0,0.4,1)_infinite]"
                  : "opacity-0"
              )}
              data-cable={source.id}
              pathLength={1}
              stroke="white"
              strokeDasharray="0.07 1.5"
              strokeWidth={3.4}
            />
          </g>
        ))}
      </svg>

      {sources.map((source) => {
        const to = targets.find((t) => t.id === patches[source.id]);
        return (
          <button
            aria-label={`${source.name} cable, ${to ? `plugged into ${to.name}` : "not plugged in"}. Arrow keys plug it in, Escape unplugs it.`}
            className={cn(
              // Hidden until the script has worked out where it hangs.
              "opacity-0",
              "group/plug absolute -top-[22px] -left-3 z-10 h-11 w-[68px] origin-[12px_22px] touch-none outline-none",
              held === source.id ? "z-20 cursor-grabbing" : "cursor-grab"
            )}
            data-plug={source.id}
            key={source.id}
            onKeyDown={(event) => onKey(event, source.id)}
            onLostPointerCapture={() => onDrop(source.id)}
            onPointerDown={(event) => onDown(event, source.id)}
            onPointerMove={(event) => onDrag(event, source.id)}
            type="button"
          >
            <Plug color={source.color} id={source.id} />
          </button>
        );
      })}

      <span aria-live="polite" className="sr-only">
        {said}
      </span>
      <style>{KEYFRAMES}</style>
    </div>
  );
}

const KEYFRAMES = `
@keyframes patch-run {
  from { stroke-dashoffset: 0.08; }
  70%, to { stroke-dashoffset: -1.02; }
}
@keyframes patch-arrive {
  0%, 62% { opacity: 0; transform: scale(1); }
  68% { opacity: 0.55; transform: scale(1.05); }
  100% { opacity: 0; transform: scale(1.75); }
}`;

function Module({
  name,
  detail,
  icon,
  inset = false,
}: {
  name: string;
  detail: string;
  icon: ReactNode;
  inset?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex h-[76px] flex-col justify-center gap-1.5 rounded-2xl border border-zinc-200 bg-white pr-3 pl-3 sm:h-20 sm:pl-3.5 dark:border-zinc-700/70 dark:bg-zinc-800",
        inset && "pr-1.5 pl-10 sm:pl-12"
      )}
    >
      <span className="flex items-center gap-1.5 font-medium text-sm text-zinc-900 sm:gap-2 dark:text-zinc-100">
        <span className="flex size-4 shrink-0 items-center justify-center [&_svg]:size-4">
          {icon}
        </span>
        <span className="truncate" title={name}>
          {name}
        </span>
      </span>
      <span
        className="truncate text-xs text-zinc-600 starting:opacity-0 transition-opacity duration-200 dark:text-zinc-400"
        key={detail}
        title={detail}
      >
        {detail}
      </span>
    </div>
  );
}

function Socket({
  id,
  color,
  live,
  aimed,
}: {
  id: string;
  color?: string;
  live: boolean;
  aimed: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className="absolute top-1/2 left-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-gradient-to-b from-zinc-200 to-zinc-400 shadow-[0_1px_1px_rgba(0,0,0,0.25)] sm:left-3 dark:from-zinc-500 dark:to-zinc-700"
      style={{ "--cable": color ?? "transparent" } as CSSProperties}
    >
      {live ? (
        <span className="absolute inset-0 animate-[patch-arrive_1.9s_ease-out_infinite] rounded-full border-2 border-[var(--cable)] motion-reduce:hidden" />
      ) : null}
      <span
        className={cn(
          "absolute -inset-[3px] rounded-full border-2 border-[var(--cable)] transition-[scale,opacity,border-color] duration-200 ease-out",
          live || aimed ? "opacity-100" : "scale-90 opacity-0",
          aimed && "scale-115"
        )}
      />
      <span className="flex size-[22px] items-center justify-center rounded-full bg-zinc-100 ring-1 ring-black/10 dark:bg-zinc-600 dark:ring-black/30">
        <span
          className="size-3 rounded-full bg-zinc-950 shadow-[inset_0_1px_2px_rgba(0,0,0,0.9),0_0.5px_0_rgba(255,255,255,0.6)] dark:shadow-[inset_0_1px_2px_rgba(0,0,0,0.9),0_0.5px_0_rgba(255,255,255,0.25)]"
          data-socket={id}
        />
      </span>
    </span>
  );
}

/** A jack plug pointing right. The cable enters it at 0, 0. */
function Plug({ id, color }: { id: string; color: string }) {
  const dark = `color-mix(in oklab, ${color} 62%, black)`;
  const light = `color-mix(in oklab, ${color} 72%, white)`;
  return (
    <svg
      aria-hidden="true"
      className="absolute top-[22px] left-3 overflow-visible"
      fill="none"
      height="1"
      width="1"
    >
      <rect
        className="fill-black/12 dark:fill-black/45"
        height="17"
        rx="5"
        width="30"
        x="0"
        y="-2"
      />
      <rect
        className="stroke-blue-500 opacity-0 group-focus-visible/plug:opacity-100"
        height="26"
        rx="9"
        strokeWidth="2"
        width="41"
        x="-7"
        y="-13"
      />
      <g data-shaft={id}>
        <rect fill="#b9bdc6" height="7" width="17" x="27" y="-3.5" />
        <path
          d="M44 -3.5h1.5l3 2.2a1.6 1.6 0 0 1 0 2.6l-3 2.2H44z"
          fill="#b9bdc6"
        />
        <rect fill="#eef0f4" height="2" width="19" x="27" y="-2.6" />
        <rect fill="#8b909b" height="1.4" width="17" x="27" y="2.1" />
        <rect fill="#1f2024" height="7" width="1.6" x="36" y="-3.5" />
        <rect fill="#1f2024" height="7" width="1.6" x="41.4" y="-3.5" />
      </g>
      <path d="M-6 -3.2 4 -5v10L-6 3.2z" fill={dark} />
      <rect fill={dark} height="17" rx="4.5" width="24" x="2" y="-8.5" />
      <rect fill={color} height="14" rx="3.8" width="23" x="2.5" y="-8" />
      <rect fill={light} height="2.2" rx="1.1" width="18" x="5" y="-6.6" />
      {[8.5, 12.5, 16.5].map((x) => (
        <rect
          fill={dark}
          height="13"
          key={x}
          opacity="0.55"
          rx="0.8"
          width="1.6"
          x={x}
          y="-6.5"
        />
      ))}
      <rect fill="#9ca1ac" height="12" rx="1.4" width="4" x="25" y="-6" />
      <rect fill="#e9ebf0" height="3" rx="1" width="4" x="25" y="-4.6" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Demo apps
// ---------------------------------------------------------------------------

const DEFAULT_PATCHES: Patches = { stripe: "slack" };

const SOURCES: PatchSource[] = [
  {
    id: "stripe",
    name: "Stripe",
    detail: "New payment",
    color: "#7a5cff",
    icon: (
      <svg aria-hidden="true" fill="none" viewBox="100 100 312 312">
        <path
          clipRule="evenodd"
          d="m120 392 272-57.683V120l-272 58.357z"
          fill="#533afd"
          fillRule="evenodd"
        />
      </svg>
    ),
  },
  {
    id: "github",
    name: "GitHub",
    detail: "Pull request merged",
    color: "#ff7a3d",
    icon: (
      <svg aria-hidden="true" fill="currentColor" viewBox="0 0 16 16">
        <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.4 7.4 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
      </svg>
    ),
  },
  {
    id: "linear",
    name: "Linear",
    detail: "Issue closed",
    color: "#18b981",
    icon: (
      <svg aria-hidden="true" fill="#5E6AD2" viewBox="0 0 100 100">
        <path d="M1.225 61.523c-.222-.949.908-1.546 1.597-.857l36.512 36.512c.69.69.092 1.82-.857 1.597-18.425-4.323-32.93-18.827-37.252-37.252ZM.002 46.889a.99.99 0 0 0 .29.76L52.35 99.71c.201.2.478.307.76.29 2.37-.149 4.695-.46 6.963-.927.765-.157 1.03-1.096.478-1.648L2.576 39.448c-.552-.551-1.491-.286-1.648.479a50.067 50.067 0 0 0-.926 6.962ZM4.21 29.705a.988.988 0 0 0 .208 1.1l64.776 64.776c.289.29.726.375 1.1.208a49.908 49.908 0 0 0 5.185-2.684.981.981 0 0 0 .183-1.54L8.436 24.336a.981.981 0 0 0-1.541.183 49.896 49.896 0 0 0-2.684 5.185Zm8.448-11.631a.986.986 0 0 1-.045-1.354C21.78 6.46 35.111 0 49.952 0 77.592 0 100 22.407 100 50.048c0 14.84-6.46 28.172-16.72 37.338a.986.986 0 0 1-1.354-.045L12.659 18.074Z" />
      </svg>
    ),
  },
];

const TARGETS: PatchTarget[] = [
  {
    id: "notion",
    name: "Notion",
    detail: "Changelog",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 256 268">
        <path
          d="M16.092 11.538 164.09.608c18.179-1.56 22.85-.508 34.28 7.801l47.243 33.282C253.406 47.414 256 48.975 256 55.207v182.527c0 11.439-4.155 18.205-18.696 19.24L65.44 267.378c-10.913.517-16.11-1.043-21.825-8.327L8.826 213.814C2.586 205.487 0 199.254 0 191.97V29.726c0-9.352 4.155-17.153 16.092-18.188Z"
          fill="#FFF"
        />
        <path d="M164.09.608 16.092 11.538C4.155 12.573 0 20.374 0 29.726v162.245c0 7.284 2.585 13.516 8.826 21.843l34.789 45.237c5.715 7.284 10.912 8.844 21.825 8.327l171.864-10.404c14.532-1.035 18.696-7.801 18.696-19.24V55.207c0-5.911-2.336-7.614-9.21-12.66l-1.185-.856L198.37 8.409C186.94.1 182.27-.952 164.09.608ZM69.327 52.22c-14.033.945-17.216 1.159-25.186-5.323L23.876 30.778c-2.06-2.086-1.026-4.69 4.163-5.207l142.274-10.395c11.947-1.043 18.17 3.12 22.842 6.758l24.401 17.68c1.043.525 3.638 3.637.517 3.637L71.146 52.095l-1.819.125Zm-16.36 183.954V81.222c0-6.767 2.077-9.887 8.3-10.413L230.02 60.93c5.724-.517 8.31 3.12 8.31 9.879v153.917c0 6.767-1.044 12.49-10.387 13.008l-161.487 9.361c-9.343.517-13.489-2.594-13.489-10.921ZM212.377 89.53c1.034 4.681 0 9.362-4.681 9.897l-7.783 1.542v114.404c-6.758 3.637-12.981 5.715-18.18 5.715-8.308 0-10.386-2.604-16.609-10.396l-50.898-80.079v77.476l16.1 3.646s0 9.362-12.989 9.362l-35.814 2.077c-1.043-2.086 0-7.284 3.63-8.318l9.351-2.595V109.823l-12.98-1.052c-1.044-4.68 1.55-11.439 8.826-11.965l38.426-2.585 52.958 81.113v-71.76l-13.498-1.552c-1.043-5.733 3.111-9.896 8.3-10.404l35.84-2.087Z" />
      </svg>
    ),
  },
  {
    id: "slack",
    name: "Slack",
    detail: "#team",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 2447.6 2452.5">
        <path
          d="m897.4 0c-135.3.1-244.8 109.9-244.7 245.2-.1 135.3 109.5 245.1 244.8 245.2h244.8v-245.1c.1-135.3-109.5-245.1-244.9-245.3.1 0 .1 0 0 0m0 654h-652.6c-135.3.1-244.9 109.9-244.8 245.2-.2 135.3 109.4 245.1 244.7 245.3h652.7c135.3-.1 244.9-109.9 244.8-245.2.1-135.4-109.5-245.2-244.8-245.3z"
          fill="#36c5f0"
        />
        <path
          d="m2447.6 899.2c.1-135.3-109.5-245.1-244.8-245.2-135.3.1-244.9 109.9-244.8 245.2v245.3h244.8c135.3-.1 244.9-109.9 244.8-245.3zm-652.7 0v-654c.1-135.2-109.4-245-244.7-245.2-135.3.1-244.9 109.9-244.8 245.2v654c-.2 135.3 109.4 245.1 244.7 245.3 135.3-.1 244.9-109.9 244.8-245.3z"
          fill="#2eb67d"
        />
        <path
          d="m1550.1 2452.5c135.3-.1 244.9-109.9 244.8-245.2.1-135.3-109.5-245.1-244.8-245.2h-244.8v245.2c-.1 135.2 109.5 245 244.8 245.2zm0-654.1h652.7c135.3-.1 244.9-109.9 244.8-245.2.2-135.3-109.4-245.1-244.7-245.3h-652.7c-135.3.1-244.9 109.9-244.8 245.2-.1 135.4 109.4 245.2 244.7 245.3z"
          fill="#ecb22e"
        />
        <path
          d="m0 1553.2c-.1 135.3 109.5 245.1 244.8 245.2 135.3-.1 244.9-109.9 244.8-245.2v-245.2h-244.8c-135.3.1-244.9 109.9-244.8 245.2zm652.7 0v654c-.2 135.3 109.4 245.1 244.7 245.3 135.3-.1 244.9-109.9 244.8-245.2v-653.9c.2-135.3-109.4-245.1-244.7-245.3-135.4 0-244.9 109.8-244.8 245.1 0 0 0 .1 0 0"
          fill="#e01e5a"
        />
      </svg>
    ),
  },
  {
    id: "discord",
    name: "Discord",
    detail: "#releases",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 256 199">
        <path
          d="M216.856 16.597A208.502 208.502 0 0 0 164.042 0c-2.275 4.113-4.933 9.645-6.766 14.046-19.692-2.961-39.203-2.961-58.533 0-1.832-4.4-4.55-9.933-6.846-14.046a207.809 207.809 0 0 0-52.855 16.638C5.618 67.147-3.443 116.4 1.087 164.956c22.169 16.555 43.653 26.612 64.775 33.193A161.094 161.094 0 0 0 79.735 175.3a136.413 136.413 0 0 1-21.846-10.632 108.636 108.636 0 0 0 5.356-4.237c42.122 19.702 87.89 19.702 129.51 0a131.66 131.66 0 0 0 5.355 4.237 136.07 136.07 0 0 1-21.886 10.653c4.006 8.02 8.638 15.67 13.873 22.848 21.142-6.58 42.646-16.637 64.815-33.213 5.316-56.288-9.08-105.09-38.056-148.36ZM85.474 135.095c-12.645 0-23.015-11.805-23.015-26.18s10.149-26.2 23.015-26.2c12.867 0 23.236 11.804 23.015 26.2.02 14.375-10.148 26.18-23.015 26.18Zm85.051 0c-12.645 0-23.014-11.805-23.014-26.18s10.148-26.2 23.014-26.2c12.867 0 23.236 11.804 23.015 26.2 0 14.375-10.148 26.18-23.015 26.18Z"
          fill="#5865F2"
        />
      </svg>
    ),
  },
];
