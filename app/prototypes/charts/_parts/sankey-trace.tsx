"use client";

import { type KeyboardEvent, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { CARD, clamp, MUTED, sum, useSprings, useWidth } from "./kit";
import { type FlowLink, type FlowNode, layout, ribbon } from "./sankey";

const H = 400;
const BAR = 10;
const NODES: FlowNode[] = [
  { id: "subs", name: "Plans", column: 0, color: "var(--in)" },
  { id: "usage", name: "Usage", column: 0, color: "var(--in)" },
  { id: "services", name: "Services", column: 0, color: "var(--in)" },
  { id: "revenue", name: "Revenue", column: 1, color: "var(--in)" },
  { id: "gross", name: "Gross profit", column: 2, color: "var(--keep)" },
  { id: "cost", name: "Costs", column: 2, color: "var(--out)" },
  { id: "profit", name: "Profit", column: 3, color: "var(--keep)" },
  { id: "rnd", name: "Product", column: 3, color: "var(--out)" },
  { id: "sales", name: "Sales", column: 3, color: "var(--out)" },
  { id: "admin", name: "Admin", column: 3, color: "var(--out)" },
  { id: "hosting", name: "Hosting", column: 3, color: "var(--out)" },
  { id: "support", name: "Support", column: 3, color: "var(--out)" },
];
const LINKS: FlowLink[] = [
  { from: "subs", to: "revenue", value: 48.2 },
  { from: "usage", to: "revenue", value: 22.6 },
  { from: "services", to: "revenue", value: 7.4 },
  { from: "revenue", to: "gross", value: 58.4 },
  { from: "revenue", to: "cost", value: 19.8 },
  { from: "gross", to: "profit", value: 16.9 },
  { from: "gross", to: "rnd", value: 19.3 },
  { from: "gross", to: "sales", value: 15.1 },
  { from: "gross", to: "admin", value: 7.1 },
  { from: "cost", to: "hosting", value: 12.6 },
  { from: "cost", to: "support", value: 7.2 },
];
const money = (m: number) => `$${m.toFixed(1)}M`;

/** Follows a node's money both ways, splitting it in proportion. */
function trace(id: string) {
  const flow = LINKS.map(() => 0);
  const total = (key: "from" | "to", node: string) =>
    sum(LINKS.filter((l) => l[key] === node).map((l) => l.value));
  const walk = (node: string, amount: number, forward: boolean) => {
    const near = forward ? "from" : "to";
    const far = forward ? "to" : "from";
    const all = total(near, node);
    LINKS.forEach((link, i) => {
      if (link[near] === node && all) {
        const part = (amount * link.value) / all;
        flow[i] += part;
        walk(link[far], part, forward);
      }
    });
  };
  const amount = Math.max(total("from", id), total("to", id));
  walk(id, amount, true);
  walk(id, amount, false);
  return { flow, amount };
}

/** Pick any stop and its share lights up from end to end. */
export default function SankeyTrace() {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [picked, setPicked] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const id = hover ?? picked;
  const small = width < 460;

  const { nodes, links, scale } = useMemo(
    () =>
      layout(NODES, LINKS, {
        left: 0,
        right: width - (small ? 66 : 84),
        top: 4,
        height: H - 8,
        gap: 22,
        bar: BAR,
      }),
    [width, small]
  );
  const traced = useMemo(() => (id ? trace(id) : null), [id]);
  const lit = useSprings(
    LINKS.map((l, i) => (traced ? traced.flow[i] : l.value)),
    { rate: 18, damping: 0.95 }
  );
  const share = (node: string) => {
    if (!traced || node === id) {
      return null;
    }
    const inside = sum(
      LINKS.map((l, i) => (l.to === node ? traced.flow[i] : 0))
    );
    const outside = sum(
      LINKS.map((l, i) => (l.from === node ? traced.flow[i] : 0))
    );
    return Math.max(inside, outside);
  };

  const current = NODES.find((n) => n.id === id);
  const kept = traced
    ? sum(LINKS.map((l, i) => (l.to === "profit" ? traced.flow[i] : 0)))
    : 0;
  let caption = "in the year. Pick any part to follow it.";
  if (current) {
    const forward = current.column < 2 || current.id === "gross";
    caption = forward
      ? `${current.name.toLowerCase()}, ${money(kept)} of it ends as profit`
      : `goes to ${current.name.toLowerCase()}, ${Math.round(((traced?.amount ?? 0) / 78.2) * 100)}% of revenue`;
  }

  const key = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[
      event.key
    ];
    if (by) {
      event.preventDefault();
      const all = event.currentTarget.parentElement?.querySelectorAll("button");
      all?.[clamp(index + by, 0, NODES.length - 1)]?.focus();
    } else if (event.key === "Escape") {
      setPicked(null);
    }
  };

  return (
    <div
      className={cn(
        CARD,
        "[--in:#3b82f6] [--keep:#0ea672] [--out:#f0725c] dark:[--in:#5b9bff] dark:[--keep:#2cc48d] dark:[--out:#f58671]"
      )}
    >
      <p className={cn("text-sm", MUTED)}>Where the money went</p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <p className="font-semibold text-3xl tabular-nums tracking-tight">
          {money(traced ? traced.amount : 78.2)}
        </p>
        <p aria-live="polite" className={cn("text-sm tabular-nums", MUTED)}>
          {caption}
        </p>
      </div>

      <div className="relative mt-4" ref={ref} style={{ height: H }}>
        <svg
          aria-hidden="true"
          className="absolute inset-0 overflow-visible"
          height={H}
          width={width}
        >
          <defs>
            {links.map((l) => (
              <linearGradient
                gradientUnits="userSpaceOnUse"
                id={`st-${l.from}-${l.to}`}
                key={`${l.from}${l.to}`}
                x1={l.x0}
                x2={l.x1}
              >
                <stop offset="0.05" style={{ stopColor: l.source.color }} />
                <stop offset="0.95" style={{ stopColor: l.target.color }} />
              </linearGradient>
            ))}
          </defs>
          {links.map((l, i) => {
            const h = lit[i] * scale;
            // The lit band grows from the middle of its ribbon.
            const inset = (l.h - h) / 2;
            return (
              <g key={`${l.from}${l.to}`}>
                <path
                  className="fill-zinc-100 dark:fill-zinc-900"
                  d={ribbon(l.x0, l.y0, l.x1, l.y1, l.h)}
                />
                <path
                  d={ribbon(
                    l.x0,
                    l.y0 + inset,
                    l.x1,
                    l.y1 + inset,
                    Math.max(0, h)
                  )}
                  fill={`url(#st-${l.from}-${l.to})`}
                  fillOpacity={traced ? 0.62 : 0.34}
                  style={{ transition: "fill-opacity 200ms ease-out" }}
                />
              </g>
            );
          })}
          {nodes.map((n) => {
            const part = share(n.id);
            const idle = traced !== null && n.id !== id && !part;
            return (
              <rect
                className="transition-opacity duration-200"
                height={Math.max(2, n.h)}
                key={n.id}
                opacity={idle ? 0.25 : 1}
                rx={3}
                style={{ fill: n.color }}
                width={BAR}
                x={n.x}
                y={n.y}
              />
            );
          })}
        </svg>
        {nodes.map((n, i) => {
          const part = share(n.id);
          const idle = traced !== null && n.id !== id && !part;
          const last = n.column === 3;
          const amount = part || n.value;
          return (
            <button
              aria-label={`${n.name}, ${money(n.value)}`}
              aria-pressed={picked === n.id}
              className="group absolute rounded-lg outline-none"
              key={n.id}
              onBlur={() => setHover(null)}
              onClick={() => setPicked((p) => (p === n.id ? null : n.id))}
              onFocus={(event) => {
                if (event.currentTarget.matches(":focus-visible")) {
                  setHover(n.id);
                }
              }}
              onKeyDown={(event) => key(event, i)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                  setHover(n.id);
                }
              }}
              onPointerLeave={() => setHover(null)}
              style={
                last
                  ? {
                      top: n.y + n.h / 2 - 20,
                      left: n.x - 8,
                      right: 0,
                      height: 40,
                    }
                  : {
                      top: n.y + n.h / 2 - Math.max(20, n.h / 2),
                      left: n.x - 4,
                      width: small ? 92 : 110,
                      height: Math.max(40, n.h),
                    }
              }
              type="button"
            >
              <span
                className={cn(
                  "absolute top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md text-left text-xs ring-zinc-400 transition-opacity duration-200 group-focus-visible:ring-2",
                  last ? "left-[26px]" : "left-[22px]",
                  idle && "opacity-35"
                )}
              >
                <span className="block font-medium text-[13px] tabular-nums leading-4">
                  {money(amount)}
                </span>
                <span
                  className={cn(
                    "block leading-[14px]",
                    last ? MUTED : "text-zinc-700 dark:text-zinc-300"
                  )}
                >
                  {n.name}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
