"use client";

import { type KeyboardEvent, type PointerEvent, useState } from "react";
import { cn } from "@/lib/utils";
import {
  CARD,
  clamp,
  FOCUS,
  f,
  lerp,
  MUTED,
  seeded,
  spread,
  ticks,
  usd,
  useSprings,
  useWidth,
} from "./kit";

const H = 280;
const TOP = 16;
const BOTTOM = 40;
/** Room for the axis numbers, so no line runs through them. */
const LEFT = 40;
const DAYS = 180;
const DAY = 86_400_000;
const FIRST = Date.parse("2026-06-29T00:00:00Z");
const STAKE = 10_000;

function walk(seed: number, drift: number, swing: number, dip: number) {
  const random = seeded(seed);
  let v = 100;
  let slow = 0;
  return Array.from({ length: DAYS }, (_, i) => {
    slow = slow * 0.92 + (random() - 0.5) * swing;
    const shock = Math.exp(-(((i - 78) / 9) ** 2)) * dip;
    v *=
      1 + drift + slow / 100 + (random() - 0.5) * (swing / 160) - shock / 100;
    return v;
  });
}

const ASSETS = [
  { name: "Tech fund", color: "var(--a)", values: walk(9, 0.0027, 0.42, 1.5) },
  {
    name: "World index",
    color: "var(--b)",
    values: walk(31, 0.0011, 0.2, 0.7),
  },
  { name: "Gold", color: "var(--c)", values: walk(58, 0.0009, 0.24, -0.55) },
  { name: "Bonds", color: "var(--d)", values: walk(17, 0.0002, 0.07, -0.05) },
];

const at = (values: number[], i: number) => {
  const lo = Math.floor(i);
  const hi = Math.min(values.length - 1, lo + 1);
  return lerp(values[lo], values[hi], i - lo);
};

const day = (index: number) =>
  new Date(FIRST + Math.round(index) * DAY).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

/** Drag the day you bought, and every line starts again from zero there. */
export default function LineRebase() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [anchor, setAnchor] = useState(88);
  const [dragging, setDragging] = useState(false);

  const gutter = width < 420 ? 80 : 104;
  const right = width - gutter;
  const last = DAYS - 1;
  const maxAnchor = last - 14;

  // Under the finger the anchor is exact; the scale eases after it.
  const [shownAnchor] = useSprings([anchor], { instant: dragging, rate: 22 });
  const growth = ASSETS.map((a) => {
    const base = at(a.values, shownAnchor);
    return a.values.map((v) => (v / base - 1) * 100);
  });
  const seen = growth.flat();
  const [lo, hi] = useSprings([Math.min(...seen) - 2, Math.max(...seen) + 3], {
    rate: 16,
  });

  const xOf = (i: number) => LEFT + (i / last) * (right - LEFT);
  const yOf = (v: number) =>
    TOP + (1 - (v - lo) / (hi - lo)) * (H - TOP - BOTTOM);
  const ends = growth.map((g) => g[last]);
  const labelY = useSprings(
    spread(ends.map(yOf), 38, TOP + 10, H - BOTTOM - 10),
    { rate: 24 }
  );
  const best = ends.indexOf(Math.max(...ends));
  const ax = xOf(shownAnchor);
  const zero = yOf(0);

  const line = (g: number[]) =>
    g.map((v, i) => `${i ? "L" : "M"}${f(xOf(i))} ${f(yOf(v))}`).join("");

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setAnchor(
      clamp(
        ((event.clientX - box.left - LEFT) / (right - LEFT)) * last,
        0,
        maxAnchor
      )
    );
  };
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      PageDown: -14,
      PageUp: 14,
      Home: -last,
      End: last,
    };
    if (event.key in step) {
      event.preventDefault();
      setAnchor((a) =>
        clamp(
          Math.round(a) + step[event.key] * (event.shiftKey ? 7 : 1),
          0,
          maxAnchor
        )
      );
    }
  };

  const worth = (pct: number) => usd(STAKE * (1 + pct / 100));

  return (
    <div
      className={cn(
        CARD,
        "[--a:#6d4ae0] [--b:#18181b] [--c:#e0662b] [--d:#a1a1aa] dark:[--a:#a18bff] dark:[--b:#fafafa] dark:[--c:#ff8a4f] dark:[--d:#71717a]"
      )}
    >
      <p className={cn("text-sm", MUTED)}>
        If you had put in {usd(STAKE)} on{" "}
        <span className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
          {day(shownAnchor)}
        </span>
      </p>
      <div className="mt-1 flex items-baseline gap-2">
        <p className="font-semibold text-3xl tabular-nums tracking-tight">
          {worth(ends[best])}
        </p>
        <p className={cn("text-sm", MUTED)}>in {ASSETS[best].name} today</p>
      </div>

      <div
        aria-label="Day you invested"
        aria-valuemax={maxAnchor}
        aria-valuemin={0}
        aria-valuenow={Math.round(anchor)}
        aria-valuetext={`${day(anchor)}. ${ASSETS.map((a, i) => `${a.name} ${worth(ends[i])}`).join(", ")}`}
        className={cn(
          "relative mt-5 touch-pan-y rounded-lg",
          dragging ? "cursor-grabbing" : "cursor-ew-resize",
          FOCUS
        )}
        onKeyDown={key}
        onLostPointerCapture={() => setDragging(false)}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          move(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            setDragging(true);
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
            <clipPath id="lr-after">
              <rect
                height={H}
                width={Math.max(0, right - ax + 6)}
                x={ax}
                y={-10}
              />
            </clipPath>
            <linearGradient id="lr-wash" x1="0" x2="0" y1="0" y2="1">
              <stop
                offset="0"
                style={{ stopColor: ASSETS[best].color, stopOpacity: 0.2 }}
              />
              <stop
                offset="1"
                style={{ stopColor: ASSETS[best].color, stopOpacity: 0 }}
              />
            </linearGradient>
          </defs>
          {ticks(lo, hi, 4).map((t) => (
            <g key={t}>
              {t !== 0 && (
                <line
                  className="stroke-zinc-100 dark:stroke-zinc-900"
                  x1={LEFT}
                  x2={right}
                  y1={yOf(t)}
                  y2={yOf(t)}
                />
              )}
              <text
                className="fill-zinc-500 text-[11px] tabular-nums dark:fill-zinc-400"
                x={0}
                y={yOf(t) + 4}
              >
                {t > 0 ? "+" : ""}
                {t < 0 ? "−" : ""}
                {Math.abs(t)}%
              </text>
            </g>
          ))}
          <path
            clipPath="url(#lr-after)"
            d={`${line(growth[best])}L${right} ${f(zero)}L${LEFT} ${f(zero)}Z`}
            fill="url(#lr-wash)"
          />
          <line
            className="stroke-zinc-400 dark:stroke-zinc-600"
            x1={LEFT}
            x2={right}
            y1={zero}
            y2={zero}
          />
          {ASSETS.map((a, i) => (
            <g key={a.name}>
              <path
                d={line(growth[i])}
                fill="none"
                opacity={0.2}
                strokeWidth={1.5}
                style={{ stroke: a.color }}
              />
              <path
                clipPath="url(#lr-after)"
                d={line(growth[i])}
                fill="none"
                strokeLinejoin="round"
                strokeWidth={i === best ? 2.5 : 1.75}
                style={{ stroke: a.color }}
              />
              <path
                d={`M${right} ${f(yOf(ends[i]))}C${right + 9} ${f(yOf(ends[i]))} ${right + 4} ${f(labelY[i])} ${right + 13} ${f(labelY[i])}`}
                fill="none"
                opacity={0.5}
                strokeWidth={1.25}
                style={{ stroke: a.color }}
              />
              <circle
                className="stroke-white dark:stroke-zinc-950"
                cx={right}
                cy={yOf(ends[i])}
                r={4.5}
                strokeWidth={2}
                style={{ fill: a.color }}
              />
            </g>
          ))}
          <line
            className="stroke-zinc-900 dark:stroke-zinc-100"
            strokeWidth={1.5}
            x1={ax}
            x2={ax}
            y1={0}
            y2={H - 30}
          />
          <circle
            className="fill-zinc-900 stroke-white dark:fill-zinc-100 dark:stroke-zinc-950"
            cx={ax}
            cy={zero}
            r={6}
            strokeWidth={2.5}
          />
        </svg>
        {ASSETS.map((a, i) => (
          <div
            className="pointer-events-none absolute top-0 left-0 whitespace-nowrap"
            key={a.name}
            style={{
              transform: `translate(${right + 17}px, ${labelY[i] - 15}px)`,
            }}
          >
            <span className="block font-semibold text-[13px] tabular-nums leading-4">
              {worth(ends[i])}
            </span>
            <span className={cn("block text-[11px] leading-[14px]", MUTED)}>
              {a.name}
            </span>
          </div>
        ))}
        {/* The handle: grip and date in one pill, kept inside the plot. */}
        <div
          className="pointer-events-none absolute bottom-0 left-0 flex h-[30px] w-[92px] items-center justify-center gap-2 rounded-full bg-zinc-900 font-medium text-white text-xs tabular-nums dark:bg-zinc-100 dark:text-zinc-900"
          style={{
            transform: `translateX(${clamp(ax - 46, -8, right - 40)}px)`,
          }}
        >
          <span aria-hidden className="flex gap-[3px] opacity-50">
            <span className="h-2.5 w-px bg-current" />
            <span className="h-2.5 w-px bg-current" />
          </span>
          {day(shownAnchor)}
        </div>
      </div>
    </div>
  );
}
