"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, MUTED, useSprings, useWidth } from "./kit";
import { anchorOf, polygon, spoke } from "./radar";

const H = 348;
const AXES = ["Food", "Safety", "Transit", "Nightlife", "Internet", "Low cost"];
const N = AXES.length;
const CITIES = [
  { name: "Seoul", scores: [90, 92, 96, 88, 97, 48] },
  { name: "Bangkok", scores: [96, 66, 60, 84, 76, 86] },
  { name: "Lisbon", scores: [82, 86, 70, 78, 80, 58] },
  { name: "Berlin", scores: [72, 78, 86, 95, 72, 54] },
  { name: "Tokyo", scores: [98, 96, 98, 80, 88, 40] },
];

/** Two shapes over each other; what they share and who sticks out where. */
export default function RadarCompare() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [pair, setPair] = useState([0, 1]);
  // Which slot the next pick replaces.
  const [turn, setTurn] = useState(1);
  const [axis, setAxis] = useState<number | null>(null);

  const R = Math.min(128, width / 2 - 66);
  const cx = width / 2;
  const cy = H / 2 + 2;
  const [a, b] = pair.map((i) => CITIES[i]);
  // Loose springs, each spoke a beat after the last, so the shape wobbles in.
  const shown = useSprings([...a.scores, ...b.scores], {
    rate: 17,
    damping: 0.52,
    delay: (i) => (i % N) * 0.022,
  });
  const shape = (from: number) =>
    polygon(
      AXES.map((_, i) => spoke(i, N, (Math.max(0, shown[from + i]) / 100) * R))
    );
  const pathA = shape(0);
  const pathB = shape(N);
  const lead = a.scores.filter((s, i) => s > b.scores[i]).length;
  const [first, wins] = lead >= N - lead ? [a.name, lead] : [b.name, N - lead];

  // The two slots take turns, so a city keeps its colour while it stays.
  const choose = (index: number) => {
    if (!pair.includes(index)) {
      setPair(pair.map((c, slot) => (slot === turn ? index : c)));
      setTurn(1 - turn);
    }
  };

  return (
    <div
      className={cn(
        CARD,
        "[--a:#f0532d] [--b:#0f9d94] dark:[--a:#ff7350] dark:[--b:#2ccabf]"
      )}
    >
      <p className={cn("text-sm", MUTED)}>Where to live next</p>
      <p className="mt-1 font-semibold text-2xl tracking-tight">
        {lead === N - lead ? (
          "Too close to call"
        ) : (
          <>
            {first} leads on {wins} of {N}
          </>
        )}
      </p>

      <div className="relative mt-2" ref={ref} style={{ height: H }}>
        <svg
          className="absolute inset-0 overflow-visible"
          height={H}
          role="img"
          width={width}
        >
          <title>
            {`${a.name} and ${b.name} compared: ${AXES.map((n, i) => `${n} ${a.scores[i]} to ${b.scores[i]}`).join(", ")}`}
          </title>
          <defs>
            <clipPath id="rc-b">
              <path d={pathB} />
            </clipPath>
          </defs>
          <g transform={`translate(${cx} ${cy})`}>
            {[1, 0.75, 0.5, 0.25].map((k, i) => (
              <path
                className={cn(
                  "stroke-zinc-200 dark:stroke-zinc-800",
                  i % 2
                    ? "fill-white dark:fill-zinc-950"
                    : "fill-zinc-50 dark:fill-zinc-900/60"
                )}
                d={polygon(AXES.map((_, j) => spoke(j, N, R * k)))}
                key={k}
              />
            ))}
            {AXES.map((name, i) => {
              const [x, y] = spoke(i, N, R);
              return (
                <line
                  className={cn(
                    "transition-[stroke] duration-150",
                    axis === i
                      ? "stroke-zinc-400 dark:stroke-zinc-500"
                      : "stroke-zinc-200 dark:stroke-zinc-800"
                  )}
                  key={name}
                  x1={0}
                  x2={x}
                  y1={0}
                  y2={y}
                />
              );
            })}
            <path d={pathA} fillOpacity={0.2} style={{ fill: "var(--a)" }} />
            <path d={pathB} fillOpacity={0.2} style={{ fill: "var(--b)" }} />
            {/* Ground both cities share reads as neutral. */}
            <path
              className="fill-zinc-100 dark:fill-zinc-800"
              clipPath="url(#rc-b)"
              d={pathA}
              fillOpacity={0.85}
            />
            {[pathA, pathB].map((d, i) => (
              <path
                d={d}
                fill="none"
                key={i ? "b" : "a"}
                strokeLinejoin="round"
                strokeWidth={2}
                style={{ stroke: i ? "var(--b)" : "var(--a)" }}
              />
            ))}
            {shown.map((v, k) => {
              const i = k % N;
              const [x, y] = spoke(i, N, (Math.max(0, v) / 100) * R);
              return (
                <circle
                  className="stroke-white dark:stroke-zinc-950"
                  cx={x}
                  cy={y}
                  key={`${k < N ? "a" : "b"}${AXES[i]}`}
                  r={axis === i ? 6 : 4}
                  strokeWidth={2}
                  style={{ fill: k < N ? "var(--a)" : "var(--b)" }}
                />
              );
            })}
            {AXES.map((name, i) => {
              const [x, y] = spoke(i, N, R + 16);
              const anchor = anchorOf(i, N);
              const top = Math.abs(x) < 1 && y < 0;
              const ty = top ? y - 16 : y - 2;
              const base = { start: x, middle: x - 24, end: x - 48 }[anchor];
              return (
                <g
                  key={name}
                  onPointerEnter={() => setAxis(i)}
                  onPointerLeave={() => setAxis(null)}
                >
                  <rect
                    fill="transparent"
                    height={44}
                    width={76}
                    x={base - 14}
                    y={ty - 16}
                  />
                  <text
                    className="fill-zinc-500 text-xs dark:fill-zinc-400"
                    textAnchor={anchor}
                    x={x}
                    y={ty}
                  >
                    {name}
                  </text>
                  {[a.scores[i], b.scores[i]].map((score, side) => {
                    const best = score >= (side ? a.scores[i] : b.scores[i]);
                    return (
                      <g
                        key={side ? "b" : "a"}
                        transform={`translate(${base + side * 27} ${ty + 16})`}
                      >
                        <circle
                          cx={3}
                          cy={-4}
                          r={3}
                          style={{ fill: side ? "var(--b)" : "var(--a)" }}
                        />
                        <text
                          className={cn(
                            "font-medium text-xs tabular-nums",
                            best
                              ? "fill-zinc-900 dark:fill-zinc-100"
                              : "fill-zinc-400 dark:fill-zinc-500"
                          )}
                          x={9}
                        >
                          {score}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <fieldset
        aria-label="Cities to compare"
        className="mt-3 flex flex-wrap justify-center gap-2"
      >
        {CITIES.map((city, i) => {
          const slot = pair.indexOf(i);
          return (
            <button
              aria-pressed={slot !== -1}
              className={cn(
                "relative flex h-9 items-center gap-2 rounded-full border px-3.5 font-medium text-sm outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950",
                slot === -1
                  ? "border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                  : "border-zinc-900 dark:border-zinc-100"
              )}
              key={city.name}
              onClick={() => choose(i)}
              type="button"
            >
              {slot !== -1 && (
                <span
                  aria-hidden
                  className="size-2 rounded-full"
                  style={{ background: slot ? "var(--b)" : "var(--a)" }}
                />
              )}
              {city.name}
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}
