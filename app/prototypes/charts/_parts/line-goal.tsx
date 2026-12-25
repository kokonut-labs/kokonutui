"use client";

import { type KeyboardEvent, type PointerEvent, useState } from "react";
import { cn } from "@/lib/utils";
import {
  CARD,
  clamp,
  comma,
  FOCUS,
  f,
  MUTED,
  seeded,
  smoothPath,
  ticks,
  useSprings,
  useWidth,
} from "./kit";

const H = 280;
const TOP = 20;
const BOTTOM = 26;
const PAST = 26;
const FUTURE = 26;
const WEEK = 7 * 86_400_000;
const NOW = Date.parse("2026-12-21T00:00:00Z");
const MAX = 40_000;

function demo() {
  const random = seeded(12);
  let v = 9200;
  return Array.from({ length: PAST + 1 }, (_, i) => {
    if (i) {
      v += 150 + i * 13 + (random() - 0.45) * 420;
    }
    return Math.round(v);
  });
}

const VALUES = demo();
const TODAY = VALUES[PAST];
// Pace and its wobble, read from the last ten weeks.
const STEPS = VALUES.slice(-11)
  .map((v, i, all) => (i ? v - all[i - 1] : 0))
  .slice(1);
const PACE = STEPS.reduce((s, v) => s + v, 0) / STEPS.length;
const WOBBLE =
  Math.sqrt(STEPS.reduce((s, v) => s + (v - PACE) ** 2, 0) / STEPS.length) *
  5.2;

const date = (week: number) =>
  new Date(NOW + week * WEEK).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

/** Chance of ending above a value a few weeks out, from pace and wobble. */
function chance(goal: number, weeks: number) {
  const z = (goal - (TODAY + PACE * weeks)) / (WOBBLE * Math.sqrt(weeks));
  return 1 / (1 + Math.exp(1.702 * z));
}

const VERDICTS = [
  { from: 0.6, text: "On track", color: "var(--good)" },
  { from: 0.2, text: "A stretch", color: "var(--warn)" },
  { from: 0, text: "Out of reach at this pace", color: "var(--bad)" },
];

/** Drag the goal anywhere ahead and see what it takes to get there. */
export default function LineGoal() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [goal, setGoal] = useState({ weeks: 16, value: 23_000 });
  const [dragging, setDragging] = useState(false);

  const right = width - 14;
  const xOf = (week: number) => ((week + PAST) / (PAST + FUTURE)) * right;
  const yOf = (v: number) => TOP + (1 - v / MAX) * (H - TOP - BOTTOM);

  const odds = chance(goal.value, goal.weeks);
  const verdict = VERDICTS.find((v) => odds >= v.from) ?? VERDICTS[2];
  const need = (goal.value - TODAY) / goal.weeks;
  const [gx, gy, pct] = useSprings(
    [xOf(goal.weeks), yOf(goal.value), odds * 100],
    { rate: dragging ? 46 : 24, damping: 0.9 }
  );

  const past = smoothPath(
    VALUES.map((v, i) => [xOf(i - PAST), yOf(v)] as [number, number])
  );
  const fan = (z: number) => {
    const edge = (sign: number) =>
      Array.from({ length: FUTURE + 1 }, (_, k) => {
        const v = TODAY + PACE * k + sign * z * WOBBLE * Math.sqrt(k);
        return `${f(xOf(k))} ${f(clamp(yOf(v), 0, H - BOTTOM))}`;
      });
    return `M${edge(1).join("L")}L${edge(-1).reverse().join("L")}Z`;
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - box.left) / right;
    const py = (event.clientY - box.top - TOP) / (H - TOP - BOTTOM);
    setGoal({
      weeks: clamp(Math.round(px * (PAST + FUTURE) - PAST), 2, FUTURE),
      value: clamp(
        Math.round(((1 - py) * MAX) / 500) * 500,
        TODAY + 500,
        MAX - 1000
      ),
    });
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, 500],
      ArrowDown: [0, -500],
    };
    const by = step[event.key];
    if (by) {
      event.preventDefault();
      setGoal((g) => ({
        weeks: clamp(g.weeks + by[0], 2, FUTURE),
        value: clamp(g.value + by[1], TODAY + 500, MAX - 1000),
      }));
    }
  };

  const labelLeft = gx > width - 74;

  return (
    <div
      className={cn(
        CARD,
        "[--bad:#e11d48] [--good:#0a9d6c] [--line:#0f8f8a] [--warn:#e8602c] dark:[--bad:#fb5b7a] dark:[--good:#2fc48d] dark:[--line:#2cc5bd] dark:[--warn:#ff7f4d]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className={cn("text-sm", MUTED)}>Subscribers</p>
          <p className="mt-1 font-semibold text-3xl tabular-nums tracking-tight">
            {comma(goal.value)}
          </p>
          <p className={cn("mt-1 text-sm tabular-nums", MUTED)}>
            by {date(goal.weeks)}
          </p>
        </div>
        <div className="text-right">
          <p className={cn("text-sm", MUTED)}>Chance</p>
          <p className="mt-1 font-semibold text-3xl tabular-nums tracking-tight">
            {Math.round(pct)}%
          </p>
          <p className="mt-1 flex items-center justify-end gap-1.5 text-sm">
            <span
              className="size-2 rounded-full transition-colors duration-200"
              style={{ background: verdict.color }}
            />
            {verdict.text === VERDICTS[2].text ? "Out of reach" : verdict.text}
          </p>
        </div>
      </div>

      <div
        aria-label="Goal. Up and down change the number, left and right the date."
        aria-valuemax={MAX}
        aria-valuemin={TODAY}
        aria-valuenow={goal.value}
        aria-valuetext={`${comma(goal.value)} by ${date(goal.weeks)}, ${Math.round(odds * 100)}% chance, ${verdict.text}`}
        className={cn("relative mt-4 touch-none rounded-lg", FOCUS)}
        onKeyDown={key}
        onLostPointerCapture={() => setDragging(false)}
        onPointerDown={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          if (event.clientX - box.left < xOf(1)) {
            return;
          }
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
          move(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            move(event);
          }
        }}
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
            <linearGradient id="lg-past" x1="0" x2="0" y1="0" y2="1">
              <stop
                offset="0"
                style={{ stopColor: "var(--line)", stopOpacity: 0.22 }}
              />
              <stop
                offset="1"
                style={{ stopColor: "var(--line)", stopOpacity: 0 }}
              />
            </linearGradient>
            <linearGradient id="lg-fan" x1="0" x2="1" y1="0" y2="0">
              <stop
                offset="0"
                style={{ stopColor: "var(--line)", stopOpacity: 0.26 }}
              />
              <stop
                offset="1"
                style={{ stopColor: "var(--line)", stopOpacity: 0.05 }}
              />
            </linearGradient>
          </defs>
          {ticks(0, MAX, 4).map((t) => (
            <g key={t}>
              <line
                className="stroke-zinc-100 dark:stroke-zinc-900"
                x1={0}
                x2={width}
                y1={yOf(t)}
                y2={yOf(t)}
              />
              {t > 0 && (
                <text
                  className="fill-zinc-500 stroke-white text-[11px] tabular-nums dark:fill-zinc-400 dark:stroke-zinc-950"
                  paintOrder="stroke"
                  strokeLinejoin="round"
                  strokeWidth={4}
                  x={0}
                  y={yOf(t) - 5}
                >
                  {t / 1000}K
                </text>
              )}
            </g>
          ))}
          <path
            d={`${past}L${f(xOf(0))} ${f(yOf(0))}L0 ${f(yOf(0))}Z`}
            fill="url(#lg-past)"
          />
          <path d={fan(1.6)} fill="url(#lg-fan)" />
          <path d={fan(0.7)} fill="url(#lg-fan)" />
          <path
            d={past}
            fill="none"
            strokeLinecap="round"
            strokeWidth={2.5}
            style={{ stroke: "var(--line)" }}
          />
          <line
            className="stroke-zinc-300 dark:stroke-zinc-700"
            x1={xOf(0)}
            x2={xOf(0)}
            y1={yOf(TODAY) + 10}
            y2={H - BOTTOM}
          />
          {/* Where the goal meets both axes. */}
          <path
            className="stroke-zinc-300 dark:stroke-zinc-700"
            d={`M${f(gx)} ${f(gy + 12)}V${H - BOTTOM}`}
            fill="none"
          />
          <line
            className="transition-[stroke] duration-200"
            strokeDasharray="1 6"
            strokeLinecap="round"
            strokeWidth={2.5}
            style={{ stroke: verdict.color }}
            x1={xOf(0)}
            x2={gx}
            y1={yOf(TODAY)}
            y2={gy}
          />
          <circle
            className="stroke-white dark:stroke-zinc-950"
            cx={xOf(0)}
            cy={yOf(TODAY)}
            r={5}
            strokeWidth={2}
            style={{ fill: "var(--line)" }}
          />
          <text
            className="fill-zinc-500 text-[11px] dark:fill-zinc-400"
            x={0}
            y={H - 6}
          >
            {date(-PAST)}
          </text>
          <text
            className="fill-zinc-500 text-[11px] dark:fill-zinc-400"
            textAnchor="middle"
            x={xOf(0)}
            y={H - 6}
          >
            Today
          </text>
          <text
            className="fill-zinc-900 font-medium text-[11px] tabular-nums dark:fill-zinc-100"
            textAnchor={labelLeft ? "end" : "middle"}
            x={labelLeft ? width : Math.max(gx, xOf(0) + 52)}
            y={H - 6}
          >
            {date(goal.weeks)}
          </text>
        </svg>
        <div
          aria-hidden
          className={cn(
            "absolute top-0 left-0 grid size-11 place-items-center",
            dragging ? "cursor-grabbing" : "cursor-grab"
          )}
          style={{ transform: `translate(${gx - 22}px, ${gy - 22}px)` }}
        >
          <span
            className="grid size-6 place-items-center rounded-full border-[3px] border-white shadow-md transition-colors duration-200 dark:border-zinc-950"
            style={{ background: verdict.color }}
          >
            <span className="size-1.5 rounded-full bg-white" />
          </span>
        </div>
      </div>

      <p className={cn("mt-4 text-pretty text-sm tabular-nums", MUTED)}>
        Takes{" "}
        <span className="font-medium text-zinc-900 dark:text-zinc-100">
          {comma(need)} new a week
        </span>
        . You add {comma(PACE)} now, so that is{" "}
        <span className="font-medium text-zinc-900 dark:text-zinc-100">
          {(need / PACE).toFixed(1)}×
        </span>{" "}
        your pace.
      </p>
    </div>
  );
}
