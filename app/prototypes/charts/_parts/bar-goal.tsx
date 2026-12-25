"use client";

import { type KeyboardEvent, type PointerEvent, useState } from "react";
import { cn } from "@/lib/utils";
import {
  barPath,
  CARD,
  clamp,
  comma,
  MUTED,
  useSprings,
  useWidth,
} from "./kit";

const H = 268;
const TOP = 14;
const BOTTOM = 40;
const MAX = 14_000;
const DATA = [
  6240, 9120, 11_480, 7350, 10_260, 12_940, 5180, 8420, 9860, 10_740, 6890,
  11_920, 13_260, 9410,
];
const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function longest(hits: boolean[]) {
  let best = 0;
  let run = 0;
  for (const hit of hits) {
    run = hit ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Drag the goal line and watch which days make it. */
export default function BarGoal() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [goal, setGoal] = useState(9000);
  const [dragging, setDragging] = useState(false);
  const [hover, setHover] = useState<number | null>(null);

  const right = width - 62;
  const plot = H - TOP - BOTTOM;
  const slot = right / DATA.length;
  const thick = Math.min(26, slot * 0.68);
  const yOf = (v: number) => TOP + (1 - v / MAX) * plot;
  const hits = DATA.map((v) => v >= goal);
  const lit = useSprings(
    hits.map((h) => (h ? 1 : 0)),
    { rate: 26, damping: 0.55 }
  );
  const [line] = useSprings([goal], { instant: dragging, rate: 28 });
  const y = yOf(line);
  const count = hits.filter(Boolean).length;
  const streak = longest(hits);

  const move = (event: PointerEvent<HTMLElement>) => {
    const box = ref.current?.getBoundingClientRect();
    if (box) {
      const v = (1 - (event.clientY - box.top - TOP) / plot) * MAX;
      setGoal(clamp(Math.round(v / 100) * 100, 1000, MAX));
    }
  };
  const key = (event: KeyboardEvent<HTMLElement>) => {
    const step: Record<string, number> = {
      ArrowUp: 250,
      ArrowRight: 250,
      ArrowDown: -250,
      ArrowLeft: -250,
      PageUp: 1000,
      PageDown: -1000,
    };
    if (event.key in step) {
      event.preventDefault();
      setGoal((g) => clamp(g + step[event.key], 1000, MAX));
    }
  };

  const picked = hover === null ? null : DATA[hover];

  return (
    <div
      className={cn(
        CARD,
        "[--hit:#17a34a] [--over:#6fdc8c] dark:[--hit:#1f9d4d] dark:[--over:#6be08c]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={cn("text-sm", MUTED)}>Steps, last 14 days</p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="font-semibold text-3xl tabular-nums tracking-tight">
              {count}
              <span className="text-zinc-400 dark:text-zinc-600">/14</span>
            </p>
            <p className={cn("text-sm", MUTED)}>days on goal</p>
          </div>
        </div>
        <div className="text-right">
          <p className={cn("text-sm", MUTED)}>Best streak</p>
          <p className="mt-1 font-semibold text-3xl tabular-nums tracking-tight">
            {streak}
            <span
              className={cn("ml-1 font-normal text-sm tracking-normal", MUTED)}
            >
              {streak === 1 ? "day" : "days"}
            </span>
          </p>
        </div>
      </div>

      <div className="relative mt-5" ref={ref} style={{ height: H }}>
        <svg
          aria-hidden="true"
          className="absolute inset-0 overflow-visible"
          height={H}
          onPointerLeave={() => setHover(null)}
          width={width}
        >
          <defs>
            <pattern
              height="6"
              id="bg-miss"
              patternTransform="rotate(45)"
              patternUnits="userSpaceOnUse"
              width="6"
            >
              <line
                className="stroke-zinc-300 dark:stroke-zinc-700"
                strokeWidth="1.5"
                x1="0"
                x2="0"
                y1="0"
                y2="6"
              />
            </pattern>
          </defs>
          <line
            className="stroke-zinc-300 dark:stroke-zinc-700"
            x1={0}
            x2={right}
            y1={TOP + plot}
            y2={TOP + plot}
          />
          {DATA.map((v, i) => {
            const cx = slot * (i + 0.5);
            const on = clamp(lit[i], 0, 1);
            // A day that just made it swells a little as it lights.
            const w = thick * (1 + 0.16 * (lit[i] - on));
            const top = yOf(v);
            const over = Math.max(0, y - top);
            const short = Math.max(0, top - y);
            return (
              <g
                className="transition-opacity duration-150"
                key={`${i}-${v}`}
                onPointerEnter={() => setHover(i)}
                opacity={hover === null || hover === i ? 1 : 0.45}
              >
                <rect
                  fill="transparent"
                  height={H}
                  width={slot}
                  x={slot * i}
                  y={0}
                />
                {/* What was missing, hatched up to the line. */}
                {short > 3 && (
                  <path
                    d={barPath(cx - thick / 2, y, thick, short - 2, 5, 2)}
                    fill="url(#bg-miss)"
                    opacity={1 - on}
                  />
                )}
                <path
                  className="fill-zinc-200 dark:fill-zinc-800"
                  d={barPath(cx - w / 2, top, w, TOP + plot - top, 5)}
                />
                <path
                  d={barPath(cx - w / 2, top, w, TOP + plot - top, 5)}
                  opacity={on}
                  style={{ fill: "var(--hit)" }}
                />
                {over > 2 && (
                  <path
                    d={barPath(cx - w / 2, top, w, over - 2, 5, 2)}
                    opacity={on}
                    style={{ fill: "var(--over)" }}
                  />
                )}
                <circle
                  cx={cx}
                  cy={H - 14}
                  opacity={on}
                  r={Math.max(0, Math.min(9, slot * 0.38) * lit[i])}
                  style={{ fill: "var(--hit)" }}
                />
                <path
                  d={`M${cx - 3.6} ${H - 13.8}l2.6 2.6l4.8 -5.2`}
                  fill="none"
                  opacity={on}
                  stroke="#fff"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.75}
                />
                <text
                  className="fill-zinc-500 text-[11px] dark:fill-zinc-400"
                  opacity={1 - on}
                  textAnchor="middle"
                  x={cx}
                  y={H - 10}
                >
                  {LETTERS[i % 7]}
                </text>
              </g>
            );
          })}
          <line
            className="stroke-zinc-900 dark:stroke-zinc-100"
            strokeWidth={1.5}
            x1={0}
            x2={right + 4}
            y1={y}
            y2={y}
          />
        </svg>
        {/* The line, thick enough to grab anywhere along it. */}
        <div
          aria-label="Daily goal"
          aria-orientation="vertical"
          aria-valuemax={MAX}
          aria-valuemin={1000}
          aria-valuenow={goal}
          aria-valuetext={`${comma(goal)} steps, ${count} of 14 days on goal`}
          className={cn(
            "group absolute inset-x-0 top-0 flex h-9 touch-none items-center justify-end outline-none",
            dragging ? "cursor-grabbing" : "cursor-grab"
          )}
          onKeyDown={key}
          onLostPointerCapture={() => setDragging(false)}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            setDragging(true);
            setHover(null);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              move(event);
            }
          }}
          role="slider"
          style={{ transform: `translateY(${y - 18}px)` }}
          tabIndex={0}
        >
          <span className="flex h-7 w-[60px] items-center justify-center rounded-full bg-zinc-900 font-medium text-white text-xs tabular-nums ring-zinc-400 ring-offset-2 ring-offset-white group-focus-visible:ring-2 dark:bg-zinc-100 dark:text-zinc-900 dark:ring-offset-zinc-950">
            {comma(line)}
          </span>
        </div>
      </div>

      <p
        aria-live="polite"
        className={cn("mt-3 min-h-5 text-sm tabular-nums", MUTED)}
      >
        {picked === null || hover === null ? (
          "Drag the line to change the goal."
        ) : (
          <>
            <span className="font-medium text-zinc-900 dark:text-zinc-100">
              {comma(picked)}
            </span>{" "}
            on {NAMES[hover % 7]},{" "}
            {picked >= goal
              ? `${comma(picked - goal)} over`
              : `${comma(goal - picked)} short`}
          </>
        )}
      </p>
      <ul className="sr-only">
        {DATA.map((v, i) => (
          <li key={`${i}-${v}`}>
            {NAMES[i % 7]}: {comma(v)} steps, {v >= goal ? "on goal" : "missed"}
          </li>
        ))}
      </ul>
    </div>
  );
}
