"use client";

/**
 * @author: @dorianbaffier
 * @description: Sankey Chart
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const BAR = 10;
const GAP = 22;

export interface SankeyNode {
  id: string;
  name: string;
  /** Any CSS colour, such as "#3b82f6" or "var(--chart-1)". */
  color: string;
}

export interface SankeyLink {
  /** Node ids. */
  from: string;
  to: string;
  value: number;
}

export interface SankeyChartProps
  extends Omit<ComponentProps<"div">, "children" | "title" | "defaultValue"> {
  title?: string;
  /** Said beside the total while nothing is picked. */
  caption?: string;
  /** Nodes are stacked in this order within their column. */
  nodes?: SankeyNode[];
  /** Flows only run forward: a link back to an earlier node is left out. */
  links?: SankeyLink[];
  /** The end node the headline reports on. The largest one by default. */
  target?: string;
  /** Id of the picked node. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string | null) => void;
  /** Height of the drawing, in pixels. */
  height?: number;
  format?: "currency" | "number";
  /** Currency code, such as "EUR". A symbol works too and goes in front. */
  currency?: string;
  /** BCP 47 locale for amounts, such as "fr-FR". */
  locale?: string;
}

const CARD =
  "w-full select-none rounded-3xl border border-zinc-200 bg-white p-5 text-zinc-900 sm:p-6 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100";
const MUTED = "text-zinc-500 dark:text-zinc-400";

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const sum = (values: number[]) => values.reduce((s, v) => s + v, 0);
const f = (v: number) => v.toFixed(2);

const useIsoLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Width of an element in pixels, so strokes and type never stretch. */
function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(520);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const read = () => setWidth(Math.max(200, el.clientWidth));
    read();
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

interface SpringOptions {
  /** Natural rate, rad/s. Higher settles sooner. */
  rate?: number;
  /** 1 is critically damped; lower gives a little overshoot. */
  damping?: number;
  /** Follow the target exactly, for values under a finger. */
  instant?: boolean;
}

/**
 * Springs a list of numbers towards `target`. Retargeting mid-flight keeps the
 * speed, so nothing restarts. A list of a new length lands at once.
 */
function useSprings(target: number[], options: SpringOptions = {}) {
  const { rate = 18, damping = 1, instant = false } = options;
  const [shown, setShown] = useState(target);
  const sim = useRef({
    x: target,
    v: target.map(() => 0),
    to: target,
    raf: 0,
    last: 0,
  });
  const key = target.map((v) => v.toFixed(4)).join();

  useIsoLayoutEffect(() => {
    const s = sim.current;
    s.to = target;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (instant || still || s.x.length !== target.length) {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
      s.x = target;
      s.v = target.map(() => 0);
      setShown(target);
      return;
    }
    const step = (value: number, i: number, dt: number) => {
      const slices = Math.max(1, Math.ceil(dt * 240));
      const h = dt / slices;
      let x = value;
      for (let k = 0; k < slices; k++) {
        s.v[i] +=
          (-rate * rate * (x - s.to[i]) - 2 * damping * rate * s.v[i]) * h;
        x += s.v[i] * h;
      }
      const near = Math.max(1, Math.abs(s.to[i]));
      if (
        Math.abs(x - s.to[i]) < 0.0005 * near &&
        Math.abs(s.v[i]) < 0.005 * near
      ) {
        s.v[i] = 0;
        return s.to[i];
      }
      return x;
    };
    const tick = (now: number) => {
      const dt = s.last ? Math.min((now - s.last) / 1000, 1 / 30) : 1 / 60;
      s.last = now;
      s.x = s.x.map((x, i) => step(x, i, dt));
      setShown(s.x);
      if (s.x.some((x, i) => x !== s.to[i])) {
        s.raf = requestAnimationFrame(tick);
      } else {
        s.raf = 0;
      }
    };
    // A new target takes over the running loop, speed and all.
    cancelAnimationFrame(s.raf);
    s.last = s.raf ? s.last : 0;
    s.raf = requestAnimationFrame(tick);
  }, [key, instant, rate, damping]);

  useEffect(() => {
    const s = sim.current;
    return () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, []);

  return instant || shown.length !== target.length ? target : shown;
}

const CURRENCY_CODE = /^[a-z]{3}$/i;

/** Formats money for a currency code ("EUR"), or a symbol ("€") put in front. */
function moneyFormatter(
  currency: string,
  locale: string,
  options?: Intl.NumberFormatOptions
) {
  const isCode = CURRENCY_CODE.test(currency);
  const number = new Intl.NumberFormat(
    locale,
    isCode ? { style: "currency", currency, ...options } : options
  );
  return (value: number) =>
    isCode ? number.format(value) : `${currency}${number.format(value)}`;
}

interface PlacedNode extends SankeyNode {
  value: number;
  column: number;
  /** Nothing flows out of it. */
  end: boolean;
  x: number;
  y: number;
  h: number;
}

interface PlacedLink extends SankeyLink {
  source: PlacedNode;
  target: PlacedNode;
  /** Top edge where it leaves and where it lands. */
  y0: number;
  y1: number;
  h: number;
}

/** Drops links that would run in a circle, or to a node that isn't there. */
function forward(nodes: SankeyNode[], links: SankeyLink[]) {
  const next = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  return links.filter((l) => {
    const seen = new Set([l.to]);
    // A set grows while it is walked, so this visits all that `to` feeds.
    for (const id of seen) {
      for (const far of next.get(id) ?? []) {
        seen.add(far);
      }
    }
    const fits =
      l.value > 0 && next.has(l.from) && next.has(l.to) && !seen.has(l.from);
    if (fits) {
      next.get(l.from)?.push(l.to);
    }
    return fits;
  });
}

/** Each node sits one column after the furthest node that feeds it. */
function columnsOf(nodes: SankeyNode[], links: SankeyLink[]) {
  const column = new Map(nodes.map((n) => [n.id, 0]));
  for (let pass = 1; pass < nodes.length; pass++) {
    for (const l of links) {
      const next = (column.get(l.from) ?? 0) + 1;
      if (next > (column.get(l.to) ?? 0)) {
        column.set(l.to, next);
      }
    }
  }
  return column;
}

function layout(
  nodes: SankeyNode[],
  links: SankeyLink[],
  right: number,
  height: number
) {
  const known = forward(nodes, links);
  const column = columnsOf(nodes, known);
  const flow = (key: "from" | "to", id: string) =>
    sum(known.filter((l) => l[key] === id).map((l) => l.value));
  const placed = nodes.map((n): PlacedNode => {
    const out = flow("from", n.id);
    return {
      ...n,
      value: Math.max(out, flow("to", n.id)),
      column: column.get(n.id) ?? 0,
      end: out === 0,
      x: 0,
      y: 0,
      h: 0,
    };
  });
  const count = Math.max(...placed.map((n) => n.column), 1) + 1;
  const columns = Array.from({ length: count }, (_, c) =>
    placed.filter((n) => n.column === c)
  );
  const scale = Math.min(
    ...columns.map(
      (list) =>
        Math.max(1, height - GAP * (list.length - 1)) /
        (sum(list.map((n) => n.value)) || 1)
    )
  );
  columns.forEach((list, c) => {
    const tall =
      sum(list.map((n) => n.value)) * scale + GAP * (list.length - 1);
    let y = (height - tall) / 2;
    for (const n of list) {
      n.x = ((right - BAR) * c) / (count - 1);
      n.y = y;
      n.h = n.value * scale;
      y += n.h + GAP;
    }
  });

  const byId = new Map(placed.map((n) => [n.id, n]));
  const ribbons = known.map((l): PlacedLink => {
    const source = byId.get(l.from) as PlacedNode;
    const target = byId.get(l.to) as PlacedNode;
    return { ...l, source, target, y0: 0, y1: 0, h: l.value * scale };
  });
  // Ribbons leave and land in the order of the nodes they join.
  const stack = (near: "source" | "target", edge: "y0" | "y1") => {
    const far = near === "source" ? "target" : "source";
    const used = new Map<string, number>();
    for (const r of [...ribbons].sort((a, b) => a[far].y - b[far].y)) {
      const taken = used.get(r[near].id) ?? 0;
      r[edge] = r[near].y + taken;
      used.set(r[near].id, taken + r.h);
    }
  };
  stack("source", "y0");
  stack("target", "y1");
  return { nodes: placed, links: ribbons, scale };
}

/** Follows a node's share both ways, splitting it in proportion. */
function trace(nodes: PlacedNode[], links: PlacedLink[], id: string) {
  const lit = links.map(() => 0);
  const start = nodes.find((n) => n.id === id);
  const share = new Map([[id, start?.value ?? 0]]);
  const inOrder = [...nodes].sort((a, b) => a.column - b.column);
  const walk = (
    list: PlacedNode[],
    near: "from" | "to",
    far: "from" | "to"
  ) => {
    for (const n of list) {
      const amount = share.get(n.id) ?? 0;
      const all = sum(
        links.filter((l) => l[near] === n.id).map((l) => l.value)
      );
      links.forEach((l, i) => {
        if (l[near] === n.id && amount > 0) {
          const part = (amount * l.value) / all;
          lit[i] += part;
          share.set(l[far], (share.get(l[far]) ?? 0) + part);
        }
      });
    }
  };
  const column = start?.column ?? 0;
  walk(
    inOrder.filter((n) => n.id === id || n.column > column),
    "from",
    "to"
  );
  walk(
    inOrder.filter((n) => n.id === id || n.column < column).reverse(),
    "to",
    "from"
  );
  return { lit, share };
}

/** A ribbon with level ends, `h` thick. */
function ribbon(x0: number, y0: number, x1: number, y1: number, h: number) {
  const m = f((x0 + x1) / 2);
  return `M${f(x0)} ${f(y0)}C${m} ${f(y0)} ${m} ${f(y1)} ${f(x1)} ${f(y1)}V${f(y1 + h)}C${m} ${f(y1 + h)} ${m} ${f(y0 + h)} ${f(x0)} ${f(y0 + h)}Z`;
}

const DEMO_NODES: SankeyNode[] = [
  { id: "plans", name: "Plans", color: "var(--sk-in)" },
  { id: "usage", name: "Usage", color: "var(--sk-in)" },
  { id: "services", name: "Services", color: "var(--sk-in)" },
  { id: "revenue", name: "Revenue", color: "var(--sk-in)" },
  { id: "gross", name: "Gross profit", color: "var(--sk-keep)" },
  { id: "costs", name: "Costs", color: "var(--sk-out)" },
  { id: "profit", name: "Profit", color: "var(--sk-keep)" },
  { id: "product", name: "Product", color: "var(--sk-out)" },
  { id: "sales", name: "Sales", color: "var(--sk-out)" },
  { id: "admin", name: "Admin", color: "var(--sk-out)" },
  { id: "hosting", name: "Hosting", color: "var(--sk-out)" },
  { id: "support", name: "Support", color: "var(--sk-out)" },
];
const DEMO_LINKS: SankeyLink[] = [
  { from: "plans", to: "revenue", value: 48_200_000 },
  { from: "usage", to: "revenue", value: 22_600_000 },
  { from: "services", to: "revenue", value: 7_400_000 },
  { from: "revenue", to: "gross", value: 58_400_000 },
  { from: "revenue", to: "costs", value: 19_800_000 },
  { from: "gross", to: "profit", value: 16_900_000 },
  { from: "gross", to: "product", value: 19_300_000 },
  { from: "gross", to: "sales", value: 15_100_000 },
  { from: "gross", to: "admin", value: 7_100_000 },
  { from: "costs", to: "hosting", value: 12_600_000 },
  { from: "costs", to: "support", value: 7_200_000 },
];

/** Pick any stop and its share lights up from end to end. */
export default function SankeyChart({
  title = "Where the money went",
  caption = "in the year. Pick any part to follow it.",
  nodes: nodeList = DEMO_NODES,
  links: linkList = DEMO_LINKS,
  target = nodeList === DEMO_NODES ? "profit" : undefined,
  value,
  defaultValue = null,
  onValueChange,
  height = 392,
  format = "currency",
  currency = "USD",
  locale = "en-US",
  className,
  ...props
}: SankeyChartProps) {
  const uid = useId();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [inner, setInner] = useState(defaultValue);
  const [hover, setHover] = useState<string | null>(null);
  const picked = value === undefined ? inner : value;
  const id = hover ?? picked;

  const show = moneyFormatter(format === "currency" ? currency : "", locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const percent = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 0,
  });

  const longest = Math.max(...nodeList.map((n) => n.name.length)) * 6 + 14;
  const right = width - Math.min(longest, width * 0.28);
  const { nodes, links, scale } = useMemo(
    () => layout(nodeList, linkList, right, height),
    [nodeList, linkList, right, height]
  );
  const gap = right / Math.max(1, ...nodes.map((n) => n.column));
  const total = sum(nodes.filter((n) => n.column === 0).map((n) => n.value));
  const traced = useMemo(
    () => (id === null ? null : trace(nodes, links, id)),
    [nodes, links, id]
  );
  const lit = useSprings(traced ? traced.lit : links.map((l) => l.value), {
    rate: 18,
    damping: 0.95,
  });

  const current = nodes.find((n) => n.id === id);
  let said = caption;
  if (current && traced) {
    const ends = nodes.filter((n) => n.end && n.id !== current.id);
    const reach = (n: PlacedNode) => traced.share.get(n.id) ?? 0;
    const goal =
      ends.find((n) => n.id === target && reach(n) > 0) ??
      ends.sort((a, b) => reach(b) - reach(a))[0];
    said =
      current.end || !goal
        ? `${current.name}, ${percent.format(current.value / (total || 1))} of the total`
        : `${current.name}, ${show(reach(goal))} of it ends in ${goal.name}`;
  }

  const pick = (next: string | null) => {
    setInner(next);
    onValueChange?.(next);
  };
  const key = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[
      event.key
    ];
    if (by) {
      event.preventDefault();
      const all = event.currentTarget.parentElement?.querySelectorAll("button");
      all?.[clamp(index + by, 0, nodes.length - 1)]?.focus();
    } else if (event.key === "Escape") {
      pick(null);
    }
  };

  return (
    <div
      className={cn(
        CARD,
        "[--sk-in:#3b82f6] [--sk-keep:#0ea672] [--sk-out:#f0725c] dark:[--sk-in:#5b9bff] dark:[--sk-keep:#2cc48d] dark:[--sk-out:#f58671]",
        className
      )}
      {...props}
    >
      <p className={cn("text-sm", MUTED)}>{title}</p>
      {/* Two lines are kept on phones, so a longer sentence moves nothing. */}
      <div className="mt-1 flex min-h-16 flex-wrap content-start items-baseline gap-x-2 sm:min-h-9">
        <p className="font-semibold text-3xl tabular-nums tracking-tight">
          {show(current ? current.value : total)}
        </p>
        <p aria-live="polite" className={cn("text-sm tabular-nums", MUTED)}>
          {said}
        </p>
      </div>

      <div className="relative mt-4" ref={ref} style={{ height }}>
        <svg
          aria-hidden="true"
          className="absolute inset-0 overflow-visible"
          height={height}
          width={width}
        >
          <defs>
            {links.map((l, i) => (
              <linearGradient
                gradientUnits="userSpaceOnUse"
                id={`${uid}${i}`}
                key={`${l.from} ${l.to}`}
                x1={l.source.x + BAR}
                x2={l.target.x}
              >
                <stop offset="0.05" style={{ stopColor: l.source.color }} />
                <stop offset="0.95" style={{ stopColor: l.target.color }} />
              </linearGradient>
            ))}
          </defs>
          {links.map((l, i) => {
            const x0 = l.source.x + BAR;
            const x1 = l.target.x;
            // The lit band grows from the middle of its ribbon.
            const h = clamp((lit[i] ?? 0) * scale, 0, l.h);
            const inset = (l.h - h) / 2;
            return (
              <g key={`${l.from} ${l.to}`}>
                <path
                  className="fill-zinc-100 dark:fill-zinc-900"
                  d={ribbon(x0, l.y0, x1, l.y1, l.h)}
                />
                <path
                  className="transition-[fill-opacity] duration-200 ease-out"
                  d={ribbon(x0, l.y0 + inset, x1, l.y1 + inset, h)}
                  fill={`url(#${uid}${i})`}
                  fillOpacity={traced ? 0.62 : 0.34}
                />
              </g>
            );
          })}
          {nodes.map((n) => (
            <rect
              className="transition-opacity duration-200"
              height={Math.max(2, n.h)}
              key={n.id}
              opacity={traced && !traced.share.get(n.id) ? 0.25 : 1}
              rx={3}
              style={{ fill: n.color }}
              width={BAR}
              x={n.x}
              y={n.y}
            />
          ))}
        </svg>
        {nodes.map((n, i) => {
          const share = traced?.share.get(n.id);
          const tall = Math.max(40, n.h);
          // A thin lit band would strike the label out, so the label cuts it.
          // Low nodes keep to one line, so the name stays on its ribbon.
          const thin = !!share && !n.end && share * scale < 34;
          const low = !n.end && n.h < 34 && gap > 150;
          return (
            <button
              aria-label={`${n.name}, ${show(n.value)}`}
              aria-pressed={picked === n.id}
              className="group absolute outline-none"
              key={n.id}
              onBlur={() => setHover(null)}
              onClick={() => pick(picked === n.id ? null : n.id)}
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
              style={{
                top: n.y + n.h / 2 - tall / 2,
                left: n.x - 4,
                width: n.end ? width - n.x + 4 : Math.min(gap - 8, 130),
                height: tall,
              }}
              type="button"
            >
              <span
                className={cn(
                  "absolute top-1/2 right-0 left-[22px] -translate-y-1/2 rounded-md text-left text-xs ring-zinc-400 transition-opacity duration-200 group-focus-visible:ring-2",
                  thin &&
                    "right-auto -ml-2 bg-zinc-100 pr-1 pl-2 dark:bg-zinc-900",
                  low && "flex items-baseline gap-1.5 whitespace-nowrap",
                  traced && !share && "opacity-35"
                )}
              >
                <span className="block font-medium text-[13px] tabular-nums leading-4">
                  {show(share || n.value)}
                </span>
                <span
                  className={cn(
                    "block leading-[14px]",
                    n.end ? MUTED : "text-zinc-700 dark:text-zinc-300"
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
