"use client";

import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  CARD,
  clamp,
  FOCUS,
  f,
  lerp,
  MUTED,
  Segmented,
  useSprings,
  useWidth,
} from "./kit";
import { polygon, spoke } from "./radar";

const H = 360;
const AXES = ["Speed", "Quality", "Support", "Design", "Docs", "Uptime"];
const N = AXES.length;
const QUARTERS = [
  { name: "Q4 ’25", scores: [38, 44, 52, 34, 26, 70] },
  { name: "Q1 ’26", scores: [46, 50, 50, 46, 34, 64] },
  { name: "Q2 ’26", scores: [58, 52, 60, 62, 40, 76] },
  { name: "Q3 ’26", scores: [72, 66, 58, 74, 58, 84] },
  { name: "Q4 ’26", scores: [84, 74, 70, 88, 78, 92] },
];
const L = QUARTERS.length;
const VIEWS = ["Stack", "Flat"] as const;
const TILT = 1.06;

/** One slice per quarter, stacked in time. Turn the stack to read a side. */
export default function RadarLayers() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState(L - 1);
  const [turn, setTurn] = useState(0.42);
  const [tilt, setTilt] = useState(TILT);
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ x: 0, y: 0, turn: 0, tilt: 0 });

  const [yaw, pitch, lift] = useSprings([turn, tilt, active], {
    rate: dragging ? 60 : 14,
    damping: dragging ? 1 : 0.85,
  });

  const flat = 1 - clamp(pitch / TILT, 0, 1);
  const R = lerp(
    Math.min(148, width / 2 - 68),
    Math.min(124, width / 2 - 68),
    flat
  );
  const gap = 58;
  const cx = width / 2;
  const cy = H / 2 + 4;

  // Plane point to screen: spin about the upright axis, then lean back.
  const project = (x: number, y: number, z: number): [number, number] => {
    const px = x * Math.cos(yaw) - y * Math.sin(yaw);
    const py = x * Math.sin(yaw) + y * Math.cos(yaw);
    return [cx + px, cy + py * Math.cos(pitch) - z * Math.sin(pitch)];
  };
  const height = (layer: number) => (layer - (L - 1) / 2) * gap;
  const corner = (layer: number, i: number, k = 1) => {
    const [x, y] = spoke(i, N, (QUARTERS[layer].scores[i] / 100) * R * k);
    return project(x, y, height(layer));
  };

  const now = QUARTERS[active].scores;
  const before = QUARTERS[Math.max(0, active - 1)].scores;
  const gains = now.map((v, i) => v - before[i]);
  const mover = gains.indexOf(Math.max(...gains));
  const average = Math.round(now.reduce((s, v) => s + v, 0) / N);

  const view = tilt < 0.3 ? "Flat" : "Stack";
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const spin = { ArrowLeft: 0.2, ArrowRight: -0.2 }[event.key];
    const step = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (spin || step) {
      event.preventDefault();
      setTurn((v) => v + (spin ?? 0));
      setActive((v) => clamp(v + (step ?? 0), 0, L - 1));
    }
  };
  const start = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, turn, tilt };
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      const d = drag.current;
      setDragging(true);
      setTurn(d.turn - (event.clientX - d.x) / 130);
      setTilt(clamp(d.tilt - (event.clientY - d.y) / 180, 0, 1.3));
    }
  };

  return (
    <div
      className={cn(
        CARD,
        "[--from:#c4d8ff] [--ink:#0f3fae] [--to:#1d5cf0] dark:[--from:#1c3a7a] dark:[--ink:#cfe0ff] dark:[--to:#5a91ff]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={cn("text-sm", MUTED)}>Product score</p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="font-semibold text-3xl tabular-nums tracking-tight">
              {average}
            </p>
            <p className={cn("text-sm", MUTED)}>
              {active === 0
                ? "where it started"
                : `${AXES[mover]} up ${gains[mover]}`}
            </p>
          </div>
        </div>
        <Segmented
          label="View"
          onChange={(v) => {
            setTilt(v === "Flat" ? 0 : TILT);
            setTurn(
              v === "Flat"
                ? Math.round(turn / (Math.PI * 2)) * Math.PI * 2
                : 0.42
            );
          }}
          options={VIEWS}
          value={view}
        />
      </div>

      <div
        aria-label="Scores by quarter. Up and down change the quarter, left and right turn the stack."
        aria-valuemax={L}
        aria-valuemin={1}
        aria-valuenow={active + 1}
        aria-valuetext={`${QUARTERS[active].name}: ${AXES.map((a, i) => `${a} ${now[i]}`).join(", ")}`}
        className={cn(
          "relative mt-2 touch-pan-y rounded-2xl",
          dragging ? "cursor-grabbing" : "cursor-grab",
          FOCUS
        )}
        onKeyDown={key}
        onLostPointerCapture={() => setDragging(false)}
        onPointerDown={start}
        onPointerMove={move}
        ref={ref}
        role="slider"
        style={{ height: H }}
        tabIndex={0}
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 overflow-visible"
          height={H}
          width={width}
        >
          <defs>
            <linearGradient
              gradientUnits="userSpaceOnUse"
              id="ry-time"
              x1="0"
              x2="0"
              y1={cy + height(L - 1)}
              y2={cy - height(L - 1)}
            >
              <stop offset="0" style={{ stopColor: "var(--from)" }} />
              <stop offset="1" style={{ stopColor: "var(--to)" }} />
            </linearGradient>
          </defs>
          {/* Rings drawn once, on the slice being read. */}
          {[1, 0.5].map((k) => (
            <path
              className="fill-none stroke-zinc-200 dark:stroke-zinc-800"
              d={polygon(
                AXES.map((_, i) => {
                  const [x, y] = spoke(i, N, R * k);
                  return project(x, y, height(lift));
                })
              )}
              key={k}
            />
          ))}
          {QUARTERS.map((quarter, layer) => {
            const near = clamp(1 - Math.abs(lift - layer), 0, 1);
            const above = clamp(layer - lift, 0, 1);
            return (
              <g key={quarter.name} opacity={lerp(1, 0.28, above)}>
                {/* Threads: one per side, tracing it up through time. */}
                {layer > 0 &&
                  AXES.map((name, i) => {
                    const [x0, y0] = corner(layer - 1, i);
                    const [x1, y1] = corner(layer, i);
                    return (
                      <line
                        key={name}
                        opacity={lerp(0.8, 0.25, flat)}
                        stroke="url(#ry-time)"
                        strokeWidth={1.5}
                        x1={f(x0)}
                        x2={f(x1 + 0.01)}
                        y1={f(y0)}
                        y2={f(y1)}
                      />
                    );
                  })}
                {/* biome-ignore lint/a11y/noStaticElementInteractions: the quarter buttons below do the same for keys */}
                <path
                  className="cursor-pointer"
                  d={polygon(AXES.map((_, i) => corner(layer, i)))}
                  fillOpacity={lerp(lerp(0.2, 0.05, flat), 0.42, near)}
                  onClick={() => setActive(layer)}
                  strokeLinejoin="round"
                  strokeOpacity={lerp(0.55, 1, near)}
                  strokeWidth={lerp(1.25, 2.25, near)}
                  style={{
                    fill: `color-mix(in oklab, var(--to) ${(layer / (L - 1)) * 100}%, var(--from))`,
                    stroke: `color-mix(in oklab, var(--to) ${40 + (layer / (L - 1)) * 60}%, var(--from))`,
                  }}
                />
              </g>
            );
          })}
          {AXES.map((name, i) => {
            const [x, y] = spoke(i, N, (now[i] / 100) * R);
            const [dx, dy] = project(x, y, height(lift));
            const [lx, ly] = spoke(i, N, R + 15);
            const [tx, ty] = project(lx, ly, height(lift));
            const side = tx - cx;
            let anchor: "start" | "middle" | "end" = "middle";
            if (Math.abs(side) > 24) {
              anchor = side > 0 ? "start" : "end";
            }
            return (
              <g key={name}>
                <circle
                  className="stroke-white dark:stroke-zinc-950"
                  cx={dx}
                  cy={dy}
                  r={4}
                  strokeWidth={2}
                  style={{ fill: "var(--ink)" }}
                />
                <text
                  className="fill-zinc-500 stroke-white text-xs dark:fill-zinc-400 dark:stroke-zinc-950"
                  paintOrder="stroke"
                  strokeLinejoin="round"
                  strokeWidth={4}
                  textAnchor={anchor}
                  x={tx}
                  y={ty + 4}
                >
                  {name}{" "}
                  <tspan className="fill-zinc-900 font-medium tabular-nums dark:fill-zinc-100">
                    {now[i]}
                  </tspan>
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <fieldset
        aria-label="Quarter"
        className="mt-3 grid grid-cols-5 gap-1 sm:gap-1.5"
      >
        {QUARTERS.map((quarter, layer) => (
          <button
            aria-pressed={active === layer}
            className={cn(
              "group relative pt-3 text-left text-xs tabular-nums outline-none transition-colors duration-150 after:absolute after:inset-x-0 after:-inset-y-2 focus-visible:text-zinc-900 focus-visible:underline dark:focus-visible:text-zinc-100",
              active === layer
                ? "font-medium text-zinc-900 dark:text-zinc-100"
                : "font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            )}
            key={quarter.name}
            onClick={() => setActive(layer)}
            type="button"
          >
            <span
              aria-hidden
              className={cn(
                "absolute inset-x-0 top-0 h-1.5 rounded-full transition-opacity duration-150",
                active === layer
                  ? "opacity-100"
                  : "opacity-40 group-hover:opacity-70"
              )}
              style={{
                background: `color-mix(in oklab, var(--to) ${(layer / (L - 1)) * 100}%, var(--from))`,
              }}
            />
            {quarter.name}
          </button>
        ))}
      </fieldset>
    </div>
  );
}
