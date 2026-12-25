"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  useMemo,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  CARD,
  clamp,
  comma,
  FOCUS,
  MUTED,
  seeded,
  smoothPath,
  spread,
  sum,
  ticks,
  useSprings,
  useWidth,
} from "./kit";

const H = 268;
const TOP = 14;
const BOTTOM = 26;
/** Room for the axis numbers, so no line runs through them. */
const LEFT = 34;
const WEEKS = 26;
const DAY = 86_400_000;
const FIRST = Date.parse("2026-06-29T00:00:00Z");

interface Series {
  name: string;
  color: string;
  values: number[];
}

function demo(): Series[] {
  const random = seeded(77);
  const make = (at: (t: number, i: number) => number, noise: number) =>
    Array.from({ length: WEEKS }, (_, i) =>
      Math.round(at(i / (WEEKS - 1), i) * (1 + (random() - 0.5) * noise))
    );
  return [
    {
      name: "AI assistants",
      color: "var(--ai)",
      values: make((t) => 900 + 11_400 / (1 + Math.exp(-7 * (t - 0.62))), 0.07),
    },
    {
      name: "Search",
      color: "var(--search)",
      values: make((t) => 9600 - 2100 * t + 420 * Math.sin(t * 9), 0.05),
    },
    {
      name: "Social",
      color: "var(--social)",
      values: make(
        (t) =>
          4900 +
          900 * Math.sin(t * 8 + 0.6) +
          3600 * Math.exp(-(((t - 0.34) / 0.07) ** 2)),
        0.09
      ),
    },
    {
      name: "Email",
      color: "var(--email)",
      values: make((t) => 2500 + 1500 * t, 0.12),
    },
  ];
}

const DATA = demo();

const day = (index: number) =>
  new Date(FIRST + index * 7 * DAY).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

/** The legend rides the lines: scrub, and the names follow and overtake. */
export default function LineLabels() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [cursor, setCursor] = useState<number | null>(null);
  const [only, setOnly] = useState<number | null>(null);

  const gutter = width < 420 ? 92 : 116;
  const right = width - gutter;
  const last = WEEKS - 1;
  const at = cursor ?? last;
  const max = 13_000;
  const xOf = (i: number) => LEFT + (i / last) * (right - LEFT);
  const yOf = (v: number) => TOP + (1 - v / max) * (H - TOP - BOTTOM);

  // biome-ignore lint/correctness/useExhaustiveDependencies: scales follow the width
  const paths = useMemo(
    () =>
      DATA.map((s) =>
        smoothPath(s.values.map((v, i) => [xOf(i), yOf(v)] as [number, number]))
      ),
    [width]
  );

  const dots = DATA.map((s) => yOf(s.values[at]));
  const labelY = useSprings(spread(dots, 38, TOP + 8, H - BOTTOM - 12), {
    rate: 22,
    damping: 0.86,
  });
  const x = xOf(at);

  const read = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - box.left;
    if (
      px > right + 8 &&
      !event.currentTarget.hasPointerCapture(event.pointerId)
    ) {
      setCursor(null);
      return;
    }
    setCursor(
      clamp(Math.round(((px - LEFT) / (right - LEFT)) * last), 0, last)
    );
  };

  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    const step: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      Home: -last,
      End: last,
    };
    if (event.key === "Escape") {
      setCursor(null);
    } else if (event.key in step) {
      event.preventDefault();
      setCursor(clamp(at + step[event.key], 0, last));
    }
  };

  const total = sum(DATA.map((s) => s.values[at]));

  return (
    <div
      className={cn(
        CARD,
        "[--ai:#f0642d] [--email:#a1a1aa] [--search:#18181b] [--social:#2f6fed] dark:[--ai:#ff7a45] dark:[--email:#71717a] dark:[--search:#fafafa] dark:[--social:#5b8ff9]"
      )}
    >
      <p className={cn("text-sm", MUTED)}>Visits by source</p>
      <div className="mt-1 flex items-baseline gap-2">
        <p className="font-semibold text-3xl tabular-nums tracking-tight">
          {comma(total)}
        </p>
        <p className={cn("text-sm tabular-nums", MUTED)}>
          {cursor === null ? "this week" : `week of ${day(at)}`}
        </p>
      </div>

      <div
        aria-label="Visits by source, by week. Arrow keys move through the weeks."
        aria-valuemax={WEEKS}
        aria-valuemin={1}
        aria-valuenow={at + 1}
        aria-valuetext={`${day(at)}: ${DATA.map((s) => `${s.name} ${comma(s.values[at])}`).join(", ")}`}
        className={cn(
          "relative mt-5 cursor-crosshair touch-pan-y rounded-lg",
          FOCUS
        )}
        onBlur={() => setCursor(null)}
        onKeyDown={key}
        onPointerCancel={() => setCursor(null)}
        onPointerDown={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          if (event.clientX - box.left <= right) {
            event.currentTarget.setPointerCapture(event.pointerId);
            read(event);
          }
        }}
        onPointerLeave={() => setCursor(null)}
        onPointerMove={(event) => {
          if (
            event.pointerType === "mouse" ||
            event.currentTarget.hasPointerCapture(event.pointerId)
          ) {
            read(event);
          }
        }}
        onPointerUp={(event) => {
          if (event.pointerType !== "mouse") {
            setCursor(null);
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
            <clipPath id="ll-past">
              <rect height={H + 20} width={Math.max(0, x)} x={0} y={-10} />
            </clipPath>
          </defs>
          {ticks(0, max, 3).map((t) => (
            <g key={t}>
              <line
                className="stroke-zinc-100 dark:stroke-zinc-900"
                x1={LEFT - 6}
                x2={right}
                y1={yOf(t)}
                y2={yOf(t)}
              />
              {t > 0 && (
                <text
                  className="fill-zinc-500 text-[11px] tabular-nums dark:fill-zinc-400"
                  x={0}
                  y={yOf(t) + 4}
                >
                  {t / 1000}K
                </text>
              )}
            </g>
          ))}
          {[0, 8, 17].map((i) => (
            <text
              className="fill-zinc-500 text-[11px] dark:fill-zinc-400"
              key={i}
              x={xOf(i)}
              y={H - 4}
            >
              {day(i)}
            </text>
          ))}
          {DATA.map((s, i) => {
            const dim = only !== null && only !== i;
            return (
              <g
                className="transition-opacity duration-200 ease-out"
                key={s.name}
                opacity={dim ? 0.18 : 1}
              >
                <path
                  d={paths[i]}
                  fill="none"
                  opacity={0.14}
                  strokeWidth={2}
                  style={{ stroke: s.color }}
                />
                <path
                  clipPath="url(#ll-past)"
                  d={paths[i]}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={i === 0 ? 2.5 : 2}
                  style={{ stroke: s.color }}
                />
              </g>
            );
          })}
          {cursor !== null && (
            <line
              className="stroke-zinc-300 dark:stroke-zinc-700"
              x1={x}
              x2={x}
              y1={0}
              y2={H - BOTTOM}
            />
          )}
          {/* Leader from each point to the label that carries its name. */}
          {DATA.map((s, i) => (
            <g
              className="transition-opacity duration-200 ease-out"
              key={s.name}
              opacity={only !== null && only !== i ? 0.18 : 1}
            >
              <path
                d={`M${x} ${dots[i]}C${x + 9} ${dots[i]} ${x + 5} ${labelY[i]} ${x + 14} ${labelY[i]}`}
                fill="none"
                opacity={0.5}
                strokeWidth={1.25}
                style={{ stroke: s.color }}
              />
              <circle
                className="stroke-white dark:stroke-zinc-950"
                cx={x}
                cy={dots[i]}
                r={4.5}
                strokeWidth={2}
                style={{ fill: s.color }}
              />
            </g>
          ))}
        </svg>
        {DATA.map((s, i) => (
          <button
            aria-label={
              only === i ? "Show every source" : `Show only ${s.name}`
            }
            aria-pressed={only === i}
            className={cn(
              "absolute top-0 left-0 -ml-1 cursor-pointer whitespace-nowrap rounded-lg py-1 pr-2 pl-1 text-left outline-none transition-opacity duration-200 ease-out focus-visible:ring-2 focus-visible:ring-zinc-400",
              cursor !== null && "pointer-events-none",
              only !== null && only !== i && "opacity-35 hover:opacity-70"
            )}
            key={s.name}
            onClick={() => setOnly((o) => (o === i ? null : i))}
            style={{
              transform: `translate(${x + 18}px, ${labelY[i] - 19}px)`,
            }}
            type="button"
          >
            <span className="block font-semibold text-[13px] tabular-nums leading-4">
              {comma(s.values[at])}
            </span>
            <span className={cn("block text-[11px] leading-[14px]", MUTED)}>
              {s.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
