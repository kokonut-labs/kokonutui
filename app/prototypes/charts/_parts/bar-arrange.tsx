"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  barPath,
  CARD,
  clamp,
  FOCUS,
  MUTED,
  Segmented,
  sum,
  ticks,
  useSprings,
  useWidth,
} from "./kit";

const H = 264;
const TOP = 12;
const BOTTOM = 26;
const MODES = ["Stacked", "Side by side", "Share"] as const;
type Mode = (typeof MODES)[number];

const PLANS = [
  { name: "Enterprise", color: "var(--p1)" },
  { name: "Team", color: "var(--p2)" },
  { name: "Solo", color: "var(--p3)" },
];
const MONTHS = ["May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// Thousands of dollars, one row per month in the order of PLANS.
const DATA = [
  [12, 21, 18],
  [14, 23, 17],
  [13, 27, 19],
  [19, 26, 16],
  [24, 31, 18],
  [23, 36, 15],
  [31, 38, 17],
  [38, 41, 14],
];

const money = (k: number) => `$${k.toFixed(0)}K`;

/** The same bars, rearranged: every segment walks to its next place. */
export default function BarArrange() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [mode, setMode] = useState<Mode>("Stacked");
  // Which plan sits on the baseline, where it is easiest to compare.
  const [order, setOrder] = useState([0, 1, 2]);
  const [hover, setHover] = useState<number | null>(null);
  const at = hover ?? DATA.length - 1;

  const left = 44;
  const slot = (width - left) / DATA.length;
  const plot = H - TOP - BOTTOM;
  const max = { Stacked: 100, "Side by side": 50, Share: 100 }[mode];
  const thick = Math.min(slot * 0.62, mode === "Side by side" ? 60 : 40);

  const target = DATA.flatMap((row, m) => {
    const total = sum(row);
    const x0 = left + slot * (m + 0.5) - thick / 2;
    return row.flatMap((value, p) => {
      const place = order.indexOf(p);
      const size = mode === "Share" ? (value / total) * 100 : value;
      if (mode === "Side by side") {
        const w = (thick - 4) / 3;
        return [x0 + place * (w + 2), w, 0, (size / max) * plot, 1];
      }
      const under = sum(order.slice(0, place).map((o) => row[o]));
      const base = mode === "Share" ? (under / total) * 100 : under;
      return [
        x0,
        thick,
        (base / max) * plot,
        (size / max) * plot,
        place === 2 ? 1 : 0,
      ];
    });
  });
  // Months follow one another by a hair, so the move reads left to right.
  const shown = useSprings(target, {
    rate: 17,
    damping: 0.88,
    delay: (i) => Math.floor(i / 15) * 0.018,
  });

  const total = sum(DATA[at]);

  return (
    <div
      className={cn(
        CARD,
        "[--p1:#8c1d5b] [--p2:#e0478f] [--p3:#f3b3cf] dark:[--p1:#f9c4dc] dark:[--p2:#ea5a9d] dark:[--p3:#8f2f62]"
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div>
          <p className={cn("text-sm", MUTED)}>Revenue by plan</p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="font-semibold text-3xl tabular-nums tracking-tight">
              {money(total)}
            </p>
            <p className={cn("text-sm", MUTED)}>{MONTHS[at]}</p>
          </div>
        </div>
        <Segmented
          label="Arrange bars"
          onChange={setMode}
          options={MODES}
          value={mode}
        />
      </div>

      <div
        aria-label="Revenue by plan and month. Arrow keys read each month."
        aria-valuemax={DATA.length}
        aria-valuemin={1}
        aria-valuenow={at + 1}
        aria-valuetext={`${MONTHS[at]}: ${PLANS.map((p, i) => `${p.name} ${money(DATA[at][i])}`).join(", ")}`}
        className={cn("relative mt-5 touch-pan-y rounded-lg", FOCUS)}
        onBlur={() => setHover(null)}
        onKeyDown={(event) => {
          const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
          if (by) {
            event.preventDefault();
            setHover(clamp(at + by, 0, DATA.length - 1));
          }
        }}
        onPointerDown={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setHover(
            clamp(
              Math.floor((event.clientX - box.left - left) / slot),
              0,
              DATA.length - 1
            )
          );
        }}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setHover(
            clamp(
              Math.floor((event.clientX - box.left - left) / slot),
              0,
              DATA.length - 1
            )
          );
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
          {ticks(0, max, 4).map((t) => {
            const y = TOP + (1 - t / max) * plot;
            return (
              <g key={`${mode}${t}`}>
                <line
                  className={
                    t
                      ? "stroke-zinc-100 dark:stroke-zinc-900"
                      : "stroke-zinc-300 dark:stroke-zinc-700"
                  }
                  x1={left}
                  x2={width}
                  y1={y}
                  y2={y}
                />
                <text
                  className="fill-zinc-500 text-[11px] tabular-nums starting:opacity-0 transition-opacity duration-300 dark:fill-zinc-400"
                  x={0}
                  y={y + 4}
                >
                  {mode === "Share" ? `${t}%` : `$${t}${t ? "K" : ""}`}
                </text>
              </g>
            );
          })}
          {DATA.map((row, m) => (
            <g
              className="transition-opacity duration-150 ease-out"
              key={MONTHS[m]}
              opacity={hover === null || hover === m ? 1 : 0.35}
            >
              {row.map((_, p) => {
                const k = (m * 3 + p) * 5;
                const [x, w, base, h, top] = shown.slice(k, k + 5);
                // Touching segments keep a 2px gap of card between them.
                const gap = base > 1 ? 2 : 0;
                return (
                  <path
                    d={barPath(
                      x,
                      TOP + plot - base - h,
                      w,
                      Math.max(0, h - gap),
                      1.5 + clamp(top, 0, 1) * 4,
                      base > 1 ? 1.5 : 0
                    )}
                    key={PLANS[p].name}
                    style={{ fill: PLANS[p].color }}
                  />
                );
              })}
              <text
                className={cn(
                  "text-[11px] transition-colors duration-150",
                  at === m
                    ? "fill-zinc-900 dark:fill-zinc-100"
                    : "fill-zinc-500 dark:fill-zinc-400"
                )}
                textAnchor="middle"
                x={left + slot * (m + 0.5)}
                y={H - 5}
              >
                {MONTHS[m]}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <ul className="-mx-2 mt-4 grid grid-cols-3 gap-1">
        {PLANS.map((plan, p) => (
          <li key={plan.name}>
            <button
              aria-label={`Put ${plan.name} on the baseline`}
              aria-pressed={order[0] === p}
              className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left outline-none transition-colors duration-150 ease-out hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:hover:bg-zinc-900"
              onClick={() =>
                setOrder((o) => [
                  p,
                  ...[0, 1, 2].filter((x) => x !== p && o.includes(x)),
                ])
              }
              type="button"
            >
              <span
                aria-hidden
                className="h-8 w-1 shrink-0 rounded-full"
                style={{ background: plan.color }}
              />
              <span className="min-w-0">
                <span className="block font-medium text-sm tabular-nums leading-5">
                  {mode === "Share"
                    ? `${Math.round((DATA[at][p] / total) * 100)}%`
                    : money(DATA[at][p])}
                </span>
                <span className={cn("block truncate text-xs", MUTED)}>
                  {plan.name}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
