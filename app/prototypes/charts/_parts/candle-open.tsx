"use client";

import { type KeyboardEvent, useState } from "react";
import { cn } from "@/lib/utils";
import { type Candle, dayOf, demoCandles } from "./candles";
import {
  CARD,
  clamp,
  FOCUS,
  f,
  lerp,
  MUTED,
  signed,
  sum,
  ticks,
  useSprings,
  useWidth,
} from "./kit";

const H = 300;
const TOP = 18;
const BOTTOM = 26;
const ZOOM = 0.55;
const DATA = demoCandles(23, "2026-12-24", 44, 214, 0.0012);
// Start on the day that moved most; it has the most to show.
const WIDEST = DATA.reduce(
  (best, c, i) =>
    i > 3 && i < 19 && c.high - c.low > DATA[best].high - DATA[best].low
      ? i
      : best,
  8
);
const HOURS = ["9:30", "11 AM", "1 PM", "2:30", "4 PM"];

/** Text near either end hangs inwards, so it never leaves the candle. */
const edgeOf = (k: number, start: number, end: number) => {
  if (k < start) {
    return "start";
  }
  return k > end ? "end" : "middle";
};
const NUDGE = { start: -5, middle: 0, end: 5 };

const clock = (step: number, steps: number) => {
  const minutes = 9 * 60 + 30 + Math.round((step / (steps - 1)) * 390);
  const h = Math.floor(minutes / 60);
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

function story(c: Candle) {
  const high = c.path.indexOf(c.high);
  const low = c.path.indexOf(c.low);
  return { high, low };
}

/** Press a candle and it opens into the day that made it. */
export default function CandleOpen() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(WIDEST);
  const [scrub, setScrub] = useState<number | null>(null);

  // How open each candle is; two can be part way when you move between them.
  const openness = useSprings(
    DATA.map((_, i) => (i === at ? 1 : 0)),
    { rate: 17, damping: 0.9 }
  ).map((v) => clamp(v, 0, 1));
  const wide = Math.max(
    9,
    ((width < 420 ? 190 : 250) / width) * DATA.length * 1.4
  );
  const parts = openness.map((o) => 1 + o * wide);
  const unit = width / sum(parts);
  const lefts: number[] = [];
  let run = 0;
  for (const p of parts) {
    lefts.push(run);
    run += p * unit;
  }

  const least = Math.min(...DATA.map((c) => c.low));
  const most = Math.max(...DATA.map((c) => c.high));
  const open = at === null ? null : DATA[at];
  // Opening a day also leans the scale in on it.
  const [lo, hi] = useSprings(
    open
      ? [
          lerp(least, open.low, ZOOM) - (open.high - open.low) * 0.12,
          lerp(most, open.high, ZOOM) + (open.high - open.low) * 0.12,
        ]
      : [least, most],
    { rate: 17 }
  );
  const plot = H - TOP - BOTTOM;
  const yOf = (v: number) => TOP + (1 - (v - lo) / (hi - lo)) * plot;

  const day = at === null ? null : DATA[at];
  const change = day ? ((day.close - day.open) / day.open) * 100 : 0;
  const steps = DATA[0].path.length;
  const price = day ? day.path[scrub ?? steps - 1] : (DATA.at(-1)?.close ?? 0);

  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (by) {
      event.preventDefault();
      setScrub(null);
      setAt((a) =>
        clamp((a ?? (by > 0 ? -1 : DATA.length)) + by, 0, DATA.length - 1)
      );
    } else if (event.key === "Escape") {
      setAt(null);
    }
  };
  const indexAt = (x: number) =>
    clamp(
      lefts.findLastIndex((l) => x >= l),
      0,
      DATA.length - 1
    );

  return (
    <div className={cn(CARD, "[--line:#ee5a24] dark:[--line:#ff7d4a]")}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={cn("text-sm tabular-nums", MUTED)}>
            {day ? dayOf(day.time, true) : "Last 23 trading days"}
            {day && scrub !== null && `, ${clock(scrub, steps)}`}
          </p>
          <p className="mt-1 font-semibold text-3xl tabular-nums tracking-tight">
            ${price.toFixed(2)}
          </p>
        </div>
        {day && (
          <div className="text-right">
            <p className={cn("text-sm", MUTED)}>
              {change >= 0 ? "Closed up" : "Closed down"}
            </p>
            <p className="mt-1 font-semibold text-3xl tabular-nums tracking-tight">
              {signed(change, 2)}
            </p>
          </div>
        )}
      </div>

      <div
        aria-label="Daily candles. Arrow keys open each day, Escape closes it."
        aria-valuemax={DATA.length}
        aria-valuemin={1}
        aria-valuenow={(at ?? 0) + 1}
        aria-valuetext={
          day
            ? `${dayOf(day.time)}: opened ${day.open.toFixed(2)}, high ${day.high.toFixed(2)}, low ${day.low.toFixed(2)}, closed ${day.close.toFixed(2)}`
            : "No day open"
        }
        className={cn(
          "relative mt-5 cursor-pointer touch-pan-y overflow-hidden rounded-lg",
          FOCUS
        )}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          const i = indexAt(event.clientX - box.left);
          setScrub(null);
          setAt(i === at ? null : i);
        }}
        onKeyDown={key}
        onPointerLeave={() => setScrub(null)}
        onPointerMove={(event) => {
          if (at === null || event.pointerType !== "mouse") {
            return;
          }
          const box = event.currentTarget.getBoundingClientRect();
          const x = event.clientX - box.left;
          const size = parts[at] * unit;
          const t = (x - lefts[at] - 14) / (size - 28);
          setScrub(
            openness[at] > 0.95 && t > -0.06 && t < 1.06
              ? Math.round(clamp(t, 0, 1) * (steps - 1))
              : null
          );
        }}
        ref={ref}
        role="slider"
        style={{ height: H }}
        tabIndex={0}
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent,black_22px)]"
          height={H}
          width={width}
        >
          {ticks(lo, hi, 4).map((v) => (
            <line
              className="stroke-zinc-100 dark:stroke-zinc-900"
              key={v}
              x1={0}
              x2={width}
              y1={yOf(v)}
              y2={yOf(v)}
            />
          ))}
          {DATA.map((c, i) => {
            const o = openness[i];
            const size = parts[i] * unit;
            const x = lefts[i];
            const mid = x + size / 2;
            const thin = Math.min(13, unit * 0.62);
            const bw = lerp(thin, size - 8, o);
            const top = yOf(Math.max(c.open, c.close));
            const foot = yOf(Math.min(c.open, c.close));
            const rising = c.close >= c.open;
            const { high, low } = story(c);
            const px = (step: number) =>
              lerp(mid, x + 14 + (step / (steps - 1)) * (size - 28), o);
            const dim = at !== null && i !== at;
            const line = c.path
              .map((v, k) => `${k ? "L" : "M"}${f(px(k))} ${f(yOf(v))}`)
              .join("");
            const marks = [
              { name: "Open", v: c.open, k: 0 },
              { name: "High", v: c.high, k: high },
              { name: "Low", v: c.low, k: low },
              { name: "Close", v: c.close, k: steps - 1 },
            ];
            return (
              <g key={c.time}>
                <g
                  className="transition-opacity duration-200 ease-out"
                  opacity={dim ? 0.45 : 1}
                >
                  {/* The wicks part and travel to the moments they mark. */}
                  <line
                    className="stroke-zinc-900 dark:stroke-zinc-100"
                    opacity={lerp(1, 0.3, o)}
                    strokeDasharray={o > 0.5 ? "2 3" : undefined}
                    strokeWidth={1.5}
                    x1={px(high)}
                    x2={px(high)}
                    y1={yOf(c.high)}
                    y2={top}
                  />
                  <line
                    className="stroke-zinc-900 dark:stroke-zinc-100"
                    opacity={lerp(1, 0.3, o)}
                    strokeDasharray={o > 0.5 ? "2 3" : undefined}
                    strokeWidth={1.5}
                    x1={px(low)}
                    x2={px(low)}
                    y1={foot}
                    y2={yOf(c.low)}
                  />
                  <rect
                    className="fill-white dark:fill-zinc-950"
                    height={Math.max(1.5, foot - top)}
                    rx={lerp(2, 6, o)}
                    width={bw}
                    x={mid - bw / 2}
                    y={top}
                  />
                  <rect
                    className={cn(
                      "stroke-zinc-900 dark:stroke-zinc-100",
                      rising
                        ? "fill-transparent"
                        : "fill-zinc-900 dark:fill-zinc-100"
                    )}
                    fillOpacity={lerp(1, 0.08, o)}
                    height={Math.max(1.5, foot - top)}
                    rx={lerp(2, 6, o)}
                    strokeOpacity={lerp(1, 0.25, o)}
                    strokeWidth={1.5}
                    width={bw}
                    x={mid - bw / 2}
                    y={top}
                  />
                </g>
                {o > 0.02 && (
                  <g opacity={clamp(o * 1.6 - 0.4, 0, 1)}>
                    <path
                      d={line}
                      fill="none"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      style={{ stroke: "var(--line)" }}
                    />
                    {marks.map((m) => (
                      <circle
                        className="stroke-white dark:stroke-zinc-950"
                        cx={px(m.k)}
                        cy={yOf(m.v)}
                        key={m.name}
                        r={4}
                        strokeWidth={2}
                        style={{ fill: "var(--line)" }}
                      />
                    ))}
                  </g>
                )}
                {o > 0.6 &&
                  marks.map((m) => {
                    const up =
                      m.name === "High" ||
                      (m.name === "Open" && c.path[2] < c.open) ||
                      (m.name === "Close" && c.path[steps - 3] < c.close);
                    // An end that is also the extreme says only the extreme.
                    if (
                      (m.name === "Open" || m.name === "Close") &&
                      (m.k === high || m.k === low)
                    ) {
                      return null;
                    }
                    const edge = edgeOf(m.k, 4, steps - 5);
                    const y = yOf(m.v) + (up ? -11 : 20);
                    return (
                      <text
                        className="fill-zinc-500 stroke-white text-[11px] tabular-nums dark:fill-zinc-400 dark:stroke-zinc-950"
                        key={m.name}
                        opacity={scrub === null ? (o - 0.6) / 0.4 : 0.25}
                        paintOrder="stroke"
                        strokeLinejoin="round"
                        strokeWidth={4}
                        textAnchor={edge}
                        x={px(m.k) + NUDGE[edge]}
                        y={clamp(y, 11, H - BOTTOM)}
                      >
                        {m.name}{" "}
                        <tspan className="fill-zinc-900 font-medium dark:fill-zinc-100">
                          {m.v.toFixed(2)}
                        </tspan>
                      </text>
                    );
                  })}
                {i === at && scrub !== null && (
                  <g>
                    <line
                      className="stroke-zinc-300 dark:stroke-zinc-700"
                      x1={px(scrub)}
                      x2={px(scrub)}
                      y1={TOP}
                      y2={H - BOTTOM}
                    />
                    <circle
                      className="fill-zinc-900 stroke-white dark:fill-zinc-100 dark:stroke-zinc-950"
                      cx={px(scrub)}
                      cy={yOf(c.path[scrub])}
                      r={5}
                      strokeWidth={2}
                    />
                  </g>
                )}
                {i === at &&
                  HOURS.map((h, k) => {
                    if ((width < 420 && k % 2) || !h) {
                      return null;
                    }
                    const edge = edgeOf(k, 1, 3);
                    return (
                      <text
                        className="fill-zinc-500 text-[11px] tabular-nums dark:fill-zinc-400"
                        key={h}
                        opacity={clamp((o - 0.7) / 0.3, 0, 1)}
                        textAnchor={edge}
                        x={px((k / 4) * (steps - 1))}
                        y={H - 6}
                      >
                        {h}
                      </text>
                    );
                  })}
              </g>
            );
          })}
        </svg>
      </div>
      <div
        className={cn("mt-3 flex justify-between text-sm tabular-nums", MUTED)}
      >
        <span>{dayOf(DATA[0].time)}</span>
        <span>
          {at === null
            ? "Press a candle to open its day"
            : "Press again to close"}
        </span>
        <span>{dayOf(DATA.at(-1)?.time ?? 0)}</span>
      </div>
    </div>
  );
}
