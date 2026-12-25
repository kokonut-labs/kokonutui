"use client";

import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, clamp, MUTED, sum, usd, useSprings, useWidth } from "./kit";
import { layout, ribbon } from "./sankey";

const H = 392;
const BAR = 12;
const GAP = 22;
const INCOMES = [
  { name: "Salary", value: 4200 },
  { name: "Freelance", value: 1300 },
];
const TOTAL = sum(INCOMES.map((i) => i.value));
const COSTS = [
  { name: "Rent", color: "var(--c1)" },
  { name: "Food", color: "var(--c2)" },
  { name: "Travel", color: "var(--c3)" },
  { name: "Bills", color: "var(--c4)" },
  { name: "Fun", color: "var(--c5)" },
];

/** Pull a spend up or down; savings take whatever is left. */
export default function SankeyBudget() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [spend, setSpend] = useState([1650, 720, 480, 340, 560]);
  const [held, setHeld] = useState<number | null>(null);
  const grab = useRef({ y: 0, value: 0 });

  const saved = TOTAL - sum(spend);
  const shown = useSprings(spend, { rate: held === null ? 24 : 70 });
  const left = Math.max(0, TOTAL - sum(shown));
  const gutter = width < 420 ? 86 : 104;

  const { nodes, links, scale } = layout(
    [
      { id: "i0", name: INCOMES[0].name, column: 0, color: "var(--in)" },
      { id: "i1", name: INCOMES[1].name, column: 0, color: "var(--in)" },
      { id: "all", name: "Income", column: 1, color: "var(--in)" },
      ...COSTS.map((c, i) => ({
        id: `c${i}`,
        name: c.name,
        column: 2,
        color: c.color,
      })),
      { id: "save", name: "Savings", column: 2, color: "var(--save)" },
    ],
    [
      ...INCOMES.map((inc, i) => ({
        from: `i${i}`,
        to: "all",
        value: inc.value,
      })),
      ...COSTS.map((_, i) => ({
        from: "all",
        to: `c${i}`,
        value: Math.max(1, shown[i]),
      })),
      { from: "all", to: "save", value: Math.max(1, left) },
    ],
    {
      left: 0,
      right: width - gutter,
      top: 4,
      height: H - 12,
      gap: GAP,
      bar: BAR,
    }
  );

  const set = (i: number, raw: number) => {
    const room = spend[i] + saved;
    const value = clamp(Math.round(raw / 10) * 10, 40, room);
    setSpend((all) => all.map((v, j) => (j === i ? value : v)));
  };
  const key = (event: KeyboardEvent<HTMLElement>, i: number) => {
    const by: Record<string, number> = {
      ArrowUp: 20,
      ArrowRight: 20,
      ArrowDown: -20,
      ArrowLeft: -20,
      PageUp: 100,
      PageDown: -100,
    };
    if (event.key in by) {
      event.preventDefault();
      set(i, spend[i] + by[event.key]);
    }
  };
  const move = (event: PointerEvent<HTMLElement>, i: number) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      set(i, grab.current.value + (event.clientY - grab.current.y) / scale);
    }
  };

  return (
    <div
      className={cn(
        CARD,
        "[--c1:#f2693f] [--c2:#e0559a] [--c3:#4a86f5] [--c4:#8a8a94] [--c5:#8b5fe0] [--in:#27272a] [--save:#12a870] dark:[--c1:#ff8258] dark:[--c2:#f072b0] dark:[--c3:#6d9fff] dark:[--c4:#8a8a94] dark:[--c5:#a583f2] dark:[--in:#e4e4e7] dark:[--save:#2fc88f]"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={cn("text-sm", MUTED)}>You save</p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="font-semibold text-3xl tabular-nums tracking-tight">
              {usd(saved)}
            </p>
            <p className={cn("text-sm", MUTED)}>a month</p>
          </div>
        </div>
        <div className="text-right">
          <p className={cn("text-sm", MUTED)}>In a year</p>
          <p className="mt-1 font-semibold text-3xl tabular-nums tracking-tight">
            {usd(saved * 12)}
          </p>
        </div>
      </div>

      <div className="relative mt-5" ref={ref} style={{ height: H }}>
        <svg
          aria-hidden="true"
          className="absolute inset-0"
          height={H}
          width={width}
        >
          <defs>
            {links.map((l) => (
              <linearGradient
                gradientUnits="userSpaceOnUse"
                id={`sb-${l.from}-${l.to}`}
                key={`${l.from}${l.to}`}
                x1={l.x0}
                x2={l.x1}
              >
                <stop
                  offset="0"
                  style={{ stopColor: l.source.color, stopOpacity: 0.16 }}
                />
                <stop
                  offset="1"
                  style={{
                    stopColor: l.target.color,
                    stopOpacity: l.to === "all" ? 0.16 : 0.5,
                  }}
                />
              </linearGradient>
            ))}
          </defs>
          {links.map((l) => (
            <path
              className="transition-opacity duration-200"
              d={ribbon(l.x0, l.y0, l.x1, l.y1, l.h)}
              fill={`url(#sb-${l.from}-${l.to})`}
              key={`${l.from}${l.to}`}
              opacity={
                held === null ||
                l.to === `c${held}` ||
                l.to === "save" ||
                l.to === "all"
                  ? 1
                  : 0.45
              }
            />
          ))}
          {nodes.map((n) => (
            <rect
              height={Math.max(3, n.h)}
              key={n.id}
              rx={Math.min(4, n.h / 2)}
              style={{ fill: n.color }}
              width={BAR}
              x={n.x}
              y={n.y}
            />
          ))}
        </svg>
        {nodes.map((n) => {
          const i = n.id.startsWith("c") ? Number(n.id.slice(1)) : -1;
          const fixed = n.id === "save" ? saved : n.value;
          const value = i >= 0 ? spend[i] : fixed;
          const text = (
            <>
              <span className="block truncate font-medium text-sm tabular-nums leading-[18px]">
                {usd(value)}
              </span>
              <span className={cn("block truncate text-xs leading-4", MUTED)}>
                {n.name}
              </span>
            </>
          );
          if (i < 0) {
            return (
              <div
                className="pointer-events-none absolute top-0 left-0"
                key={n.id}
                style={{
                  transform: `translate(${n.x + BAR + 9}px, ${n.y + n.h / 2 - 17}px)`,
                }}
              >
                {n.id === "all" ? null : text}
              </div>
            );
          }
          return (
            <div
              aria-label={`${n.name} a month`}
              aria-orientation="vertical"
              aria-valuemax={spend[i] + saved}
              aria-valuemin={40}
              aria-valuenow={spend[i]}
              aria-valuetext={`${usd(spend[i])}, leaves ${usd(saved)} to save`}
              className={cn(
                "group absolute top-0 left-0 flex touch-none items-center rounded-xl outline-none ring-zinc-400 focus-visible:ring-2",
                held === i ? "cursor-grabbing" : "cursor-ns-resize"
              )}
              key={n.id}
              onKeyDown={(event) => key(event, i)}
              onLostPointerCapture={() => setHeld(null)}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                grab.current = { y: event.clientY, value: spend[i] };
                setHeld(i);
              }}
              onPointerMove={(event) => move(event, i)}
              role="slider"
              style={{
                width: gutter + BAR + 6,
                height: Math.max(40, n.h + GAP - 2),
                transform: `translate(${n.x - 6}px, ${n.y + n.h / 2 - Math.max(40, n.h + GAP - 2) / 2}px)`,
              }}
              tabIndex={0}
            >
              <span className="ml-[27px] min-w-0">{text}</span>
              {/* Says which way it goes without spending any room at rest. */}
              <span
                aria-hidden
                className={cn(
                  "mr-1 ml-auto flex flex-col gap-1 text-zinc-300 transition-colors duration-150 group-hover:text-zinc-500 dark:text-zinc-700 dark:group-hover:text-zinc-400",
                  held === i && "text-zinc-900 dark:text-zinc-100"
                )}
              >
                <svg
                  aria-hidden="true"
                  height="6"
                  viewBox="0 0 10 6"
                  width="10"
                >
                  <path
                    d="M1 5l4-4 4 4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                  />
                </svg>
                <svg
                  aria-hidden="true"
                  height="6"
                  viewBox="0 0 10 6"
                  width="10"
                >
                  <path
                    d="M1 1l4 4 4-4"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                  />
                </svg>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
