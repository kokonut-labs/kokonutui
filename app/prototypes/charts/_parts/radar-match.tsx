"use client";

import { type KeyboardEvent, type PointerEvent, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, clamp, MUTED, useSprings, useWidth } from "./kit";
import { anchorOf, polygon, spoke } from "./radar";

const H = 316;
const AXES = ["Floral", "Bright", "Fruity", "Sweet", "Nutty", "Bold"];
const N = AXES.length;
const ROW = 52;
const COFFEES = [
  { name: "Guji", from: "Ethiopia, washed", taste: [92, 82, 74, 58, 18, 26] },
  { name: "Huila", from: "Colombia, washed", taste: [40, 60, 58, 80, 46, 48] },
  { name: "Cerrado", from: "Brazil, natural", taste: [14, 24, 32, 70, 92, 70] },
  { name: "Nyeri", from: "Kenya, washed", taste: [48, 96, 88, 50, 14, 52] },
  {
    name: "Gayo",
    from: "Sumatra, wet hulled",
    taste: [16, 18, 22, 40, 62, 96],
  },
  { name: "Boquete", from: "Panama, honey", taste: [78, 58, 64, 86, 34, 24] },
];

/** 0 to 100, from the average distance between two profiles. */
const match = (a: number[], b: number[]) =>
  Math.round(
    100 -
      Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0) / a.length) * 1.35
  );

/** Pull the corners to describe a taste; the nearest coffee steps forward. */
export default function RadarMatch() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [taste, setTaste] = useState([88, 76, 72, 78, 44, 50]);
  const [held, setHeld] = useState<number | null>(null);

  const R = Math.min(116, width / 2 - 62);
  const cx = width / 2;
  const cy = H / 2;
  const scored = COFFEES.map((c, i) => ({ i, score: match(taste, c.taste) }));
  const order = [...scored].sort((p, q) => q.score - p.score || p.i - q.i);
  const best = COFFEES[order[0].i];

  const mine = useSprings(taste, {
    rate: held === null ? 24 : 60,
    damping: 0.8,
  });
  const ghost = useSprings(best.taste, { rate: 18, damping: 0.72 });
  const places = useSprings(
    COFFEES.map((_, i) => order.findIndex((o) => o.i === i)),
    { rate: 22, damping: 0.85 }
  );
  const at = (values: number[]) =>
    values.map((v, i) => spoke(i, N, (clamp(v, 0, 110) / 100) * R));

  const set = (i: number, v: number) =>
    setTaste((t) =>
      t.map((o, j) => (j === i ? clamp(Math.round(v), 6, 100) : o))
    );
  const local = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return [event.clientX - box.left - cx, event.clientY - box.top - cy];
  };
  const pull = (i: number, [x, y]: number[]) => {
    const [ux, uy] = spoke(i, N, 1);
    set(i, ((x * ux + y * uy) / R) * 100);
  };
  const key = (event: KeyboardEvent<HTMLElement>, i: number) => {
    const by: Record<string, number> = {
      ArrowUp: 4,
      ArrowRight: 4,
      ArrowDown: -4,
      ArrowLeft: -4,
      Home: -100,
      End: 100,
    };
    if (event.key in by) {
      event.preventDefault();
      set(i, taste[i] + by[event.key]);
    }
  };

  return (
    <div
      className={cn(
        CARD,
        "[--core:#7a3413] [--rim:#e27a33] dark:[--core:#a3501f] dark:[--rim:#f39a57]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className={cn("text-sm", MUTED)}>Closest to your taste</p>
          <p className="mt-1 truncate font-semibold text-2xl tracking-tight">
            {best.name}
          </p>
        </div>
        <p className="font-semibold text-2xl tabular-nums tracking-tight">
          {order[0].score}%
        </p>
      </div>

      <div
        className={cn(
          "relative mt-1 touch-none",
          held === null ? "cursor-grab" : "cursor-grabbing"
        )}
        onLostPointerCapture={() => setHeld(null)}
        onPointerDown={(event) => {
          // Whichever corner is nearest by angle, so there is nothing to miss.
          const [x, y] = local(event);
          if (Math.hypot(x, y) > R + 24) {
            return;
          }
          const turn = Math.atan2(y, x) + Math.PI / 2;
          const i = ((Math.round((turn / (Math.PI * 2)) * N) % N) + N) % N;
          event.currentTarget.setPointerCapture(event.pointerId);
          setHeld(i);
          pull(i, [x, y]);
        }}
        onPointerMove={(event) => {
          if (
            held !== null &&
            event.currentTarget.hasPointerCapture(event.pointerId)
          ) {
            pull(held, local(event));
          }
        }}
        ref={ref}
        style={{ height: H }}
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 overflow-visible"
          height={H}
          width={width}
        >
          <defs>
            <radialGradient
              cx="0"
              cy="0"
              gradientUnits="userSpaceOnUse"
              id="rm-fill"
              r={R}
            >
              <stop
                offset="0"
                style={{ stopColor: "var(--core)", stopOpacity: 1 }}
              />
              <stop
                offset="1"
                style={{ stopColor: "var(--rim)", stopOpacity: 1 }}
              />
            </radialGradient>
          </defs>
          <g transform={`translate(${cx} ${cy})`}>
            {[1, 0.75, 0.5, 0.25].map((k) => (
              <circle
                className="fill-none stroke-zinc-200 dark:stroke-zinc-800"
                key={k}
                r={R * k}
              />
            ))}
            {AXES.map((name, i) => {
              const [x, y] = spoke(i, N, R);
              return (
                <line
                  className="stroke-zinc-200 dark:stroke-zinc-800"
                  key={name}
                  x2={x}
                  y2={y}
                />
              );
            })}
            <path
              d={polygon(at(mine))}
              fill="url(#rm-fill)"
              opacity={0.92}
              strokeLinejoin="round"
              strokeWidth={6}
              style={{ stroke: "url(#rm-fill)" }}
            />
            {/* The coffee's own profile, to see where it differs. */}
            <path
              className="fill-none stroke-zinc-900 dark:stroke-white"
              d={polygon(at(ghost))}
              strokeDasharray="4 4"
              strokeLinejoin="round"
              strokeWidth={1.5}
            />
            {AXES.map((name, i) => {
              const [x, y] = spoke(i, N, R + 20);
              return (
                <text
                  className={cn(
                    "text-xs transition-[fill] duration-150",
                    held === i
                      ? "fill-zinc-900 font-medium dark:fill-zinc-100"
                      : "fill-zinc-500 dark:fill-zinc-400"
                  )}
                  key={name}
                  textAnchor={anchorOf(i, N)}
                  x={x}
                  y={y + 4}
                >
                  {name}
                </text>
              );
            })}
          </g>
        </svg>
        {at(mine).map(([x, y], i) => (
          <span
            aria-label={AXES[i]}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={taste[i]}
            className="group absolute top-0 left-0 grid size-11 place-items-center rounded-full outline-none"
            key={AXES[i]}
            onKeyDown={(event) => key(event, i)}
            role="slider"
            style={{
              transform: `translate(${cx + x - 22}px, ${cy + y - 22}px)`,
            }}
            tabIndex={0}
          >
            <span
              className={cn(
                "rounded-full border-[3px] bg-white shadow-sm ring-zinc-900 transition-[width,height] duration-150 ease-out group-focus-visible:ring-2 dark:ring-white",
                held === i ? "size-6" : "size-[18px]"
              )}
              style={{ borderColor: "var(--rim)" }}
            />
          </span>
        ))}
      </div>

      <ul className="relative mt-3 overflow-hidden" style={{ height: ROW * 3 }}>
        {COFFEES.map((coffee, i) => {
          const place = order.findIndex((o) => o.i === i);
          const score = scored[i].score;
          return (
            <li
              aria-hidden={place > 2}
              className={cn(
                "absolute inset-x-0 top-0 flex items-center gap-3 border-zinc-100 border-t bg-white transition-opacity duration-200 dark:border-zinc-900 dark:bg-zinc-950",
                place > 2 && "opacity-0"
              )}
              key={coffee.name}
              style={{
                height: ROW,
                transform: `translateY(${places[i] * ROW}px)`,
                zIndex: N - place,
              }}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-sm">
                  {coffee.name}
                </span>
                <span className={cn("block truncate text-xs", MUTED)}>
                  {coffee.from}
                </span>
              </span>
              <span className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-900">
                <span
                  className="block h-full origin-left rounded-full transition-transform duration-200 ease-out"
                  style={{
                    background: place ? "var(--rim)" : "var(--core)",
                    transform: `scaleX(${score / 100})`,
                  }}
                />
              </span>
              <span className="w-9 text-right text-sm tabular-nums">
                {score}%
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
