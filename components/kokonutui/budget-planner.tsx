"use client";

/**
 * @author: @dorianbaffier
 * @description: Budget Planner
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const H = 384;
const BAR = 12;
const GAP = 22;
const ROW = 36;
const LOW = 14;

export interface BudgetIncome {
  name: string;
  amount: number;
}

export interface BudgetCategory {
  name: string;
  amount: number;
  /** Any CSS colour, such as "#f2693f" or "var(--chart-1)". */
  color: string;
}

export interface BudgetPlannerProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  title?: string;
  /** Money coming in each month. */
  incomes?: BudgetIncome[];
  /** Where it goes. Whatever is left is saved. */
  categories?: BudgetCategory[];
  savingsLabel?: string;
  /** Called with every category's new amount and what is left to save. */
  onValueChange?: (amounts: number[], saved: number) => void;
  /** Amounts land on multiples of this. */
  step?: number;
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

/** A ribbon with level ends, `h` thick. */
function ribbon(x0: number, y0: number, x1: number, y1: number, h: number) {
  const m = f((x0 + x1) / 2);
  return `M${f(x0)} ${f(y0)}C${m} ${f(y0)} ${m} ${f(y1)} ${f(x1)} ${f(y1)}V${f(y1 + h)}C${m} ${f(y1 + h)} ${m} ${f(y0 + h)} ${f(x0)} ${f(y0 + h)}Z`;
}

interface Block {
  y: number;
  h: number;
}

/**
 * Stacks amounts down the middle of the drawing. Tiny ones keep room for their
 * label, and the gaps give way when that fills the height.
 */
function stack(amounts: number[], scale: number): Block[] {
  const rooms = amounts.map((amount) => Math.max(LOW, amount * scale));
  const gap = Math.min(GAP, (H - sum(rooms)) / Math.max(1, rooms.length - 1));
  let y = (H - sum(rooms) - gap * (rooms.length - 1)) / 2;
  return amounts.map((amount, i) => {
    const h = amount * scale;
    const block = { y: y + (rooms[i] - h) / 2, h };
    y += rooms[i] + gap;
    return block;
  });
}

const DEMO_INCOMES: BudgetIncome[] = [
  { name: "Salary", amount: 4200 },
  { name: "Freelance", amount: 1300 },
];
const DEMO_CATEGORIES: BudgetCategory[] = [
  { name: "Rent", amount: 1650, color: "var(--bp-a)" },
  { name: "Food", amount: 720, color: "var(--bp-b)" },
  { name: "Travel", amount: 480, color: "var(--bp-c)" },
  { name: "Bills", amount: 340, color: "var(--bp-d)" },
  { name: "Fun", amount: 560, color: "var(--bp-e)" },
];

/** Pull a spend up or down; savings take whatever is left. */
export default function BudgetPlanner({
  title = "You save",
  incomes = DEMO_INCOMES,
  categories = DEMO_CATEGORIES,
  savingsLabel = "Savings",
  onValueChange,
  step = 10,
  currency = "USD",
  locale = "en-US",
  className,
  ...props
}: BudgetPlannerProps) {
  const uid = useId();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [spend, setSpend] = useState(() => categories.map((c) => c.amount));
  const [held, setHeld] = useState<number | null>(null);
  const grab = useRef({ y: 0, amount: 0 });

  const money = moneyFormatter(currency, locale, { maximumFractionDigits: 0 });
  const total = sum(incomes.map((i) => i.amount));
  const saved = total - sum(spend);
  const shown = useSprings(spend, { rate: held === null ? 24 : 70 });
  const left = Math.max(0, total - sum(shown));

  const longest = Math.max(
    money(total).length * 8,
    ...categories.map((c) => c.name.length * 6.4),
    savingsLabel.length * 6.4
  );
  const gutter = Math.min(longest + 42, width * 0.4);
  const mid = (width - gutter - BAR) / 2;
  const end = width - gutter - BAR;
  // One scale for every column, set by the one with the most gaps.
  const scale =
    (H - GAP * Math.max(categories.length, incomes.length - 1)) /
    (Math.max(total, sum(spend)) || 1);

  const inflow = stack(
    incomes.map((i) => i.amount),
    scale
  );
  const outflow = stack([...shown, left], scale);
  const [hub] = stack([total], scale);
  const colors = [...categories.map((c) => c.color), "var(--bp-save)"];
  const names = [...categories.map((c) => c.name), savingsLabel];
  // Where each ribbon meets the bar in the middle.
  const offset = (blocks: Block[], i: number) =>
    hub.y + sum(blocks.slice(0, i).map((b) => b.h));

  const set = (i: number, raw: number) => {
    const room = Math.max(0, spend[i] + saved);
    const amount = clamp(Math.round(raw / step) * step, 0, room);
    if (amount !== spend[i]) {
      const next = spend.map((v, j) => (j === i ? amount : v));
      setSpend(next);
      onValueChange?.(next, total - sum(next));
    }
  };
  const key = (event: KeyboardEvent<HTMLDivElement>, i: number) => {
    const by: Record<string, number> = {
      ArrowUp: step * 2,
      ArrowRight: step * 2,
      ArrowDown: step * -2,
      ArrowLeft: step * -2,
      PageUp: step * 10,
      PageDown: step * -10,
      Home: -total,
      End: total,
    };
    if (event.key in by) {
      event.preventDefault();
      set(i, spend[i] + by[event.key]);
    }
  };
  const move = (event: PointerEvent<HTMLDivElement>, i: number) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      set(i, grab.current.amount + (event.clientY - grab.current.y) / scale);
    }
  };

  return (
    <div
      className={cn(
        CARD,
        "[--bp-a:#f2693f] [--bp-b:#e0559a] [--bp-c:#4a86f5] [--bp-d:#8a8a94] [--bp-e:#8b5fe0] [--bp-in:#27272a] [--bp-save:#12a870] dark:[--bp-a:#ff8258] dark:[--bp-b:#f072b0] dark:[--bp-c:#6d9fff] dark:[--bp-d:#8a8a94] dark:[--bp-e:#a583f2] dark:[--bp-in:#e4e4e7] dark:[--bp-save:#2fc88f]",
        className
      )}
      {...props}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <p className={cn("text-sm", MUTED)}>{title}</p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className="font-semibold text-3xl tabular-nums tracking-tight">
              {money(saved)}
            </p>
            <p className={cn("text-sm", MUTED)}>a month</p>
          </div>
        </div>
        <div className="text-right">
          <p className={cn("text-sm", MUTED)}>In a year</p>
          <p className="mt-1 font-semibold text-3xl tabular-nums tracking-tight">
            {money(saved * 12)}
          </p>
        </div>
      </div>

      <div className="relative mt-5" ref={ref} style={{ height: H }}>
        <svg
          aria-hidden="true"
          className="absolute inset-0 overflow-visible"
          height={H}
          width={width}
        >
          <defs>
            {colors.map((color, i) => (
              <linearGradient
                gradientUnits="userSpaceOnUse"
                id={`${uid}${i}`}
                key={names[i]}
                x1={mid + BAR}
                x2={end}
              >
                <stop
                  offset="0"
                  style={{ stopColor: "var(--bp-in)", stopOpacity: 0.16 }}
                />
                <stop
                  offset="1"
                  style={{ stopColor: color, stopOpacity: 0.5 }}
                />
              </linearGradient>
            ))}
          </defs>
          {inflow.map((block, i) => (
            <g key={incomes[i].name}>
              <path
                d={ribbon(BAR, block.y, mid, offset(inflow, i), block.h)}
                fillOpacity={0.16}
                style={{ fill: "var(--bp-in)" }}
              />
              <rect
                height={Math.max(3, block.h)}
                rx={Math.min(4, block.h / 2)}
                style={{ fill: "var(--bp-in)" }}
                width={BAR}
                x={0}
                y={block.y}
              />
            </g>
          ))}
          <rect
            height={hub.h}
            rx={4}
            style={{ fill: "var(--bp-in)" }}
            width={BAR}
            x={mid}
            y={hub.y}
          />
          {outflow.map((block, i) => {
            const quiet = held !== null && held !== i && i < shown.length;
            return (
              <g key={names[i]}>
                <path
                  className="transition-opacity duration-200"
                  d={ribbon(
                    mid + BAR,
                    offset(outflow, i),
                    end,
                    block.y,
                    block.h
                  )}
                  fill={`url(#${uid}${i})`}
                  opacity={quiet ? 0.45 : 1}
                />
                <rect
                  height={Math.max(3, block.h)}
                  rx={Math.min(4, Math.max(3, block.h) / 2)}
                  style={{ fill: colors[i] }}
                  width={BAR}
                  x={end}
                  y={block.y}
                />
              </g>
            );
          })}
        </svg>
        {incomes.map((income, i) => (
          <Amount
            amount={money(income.amount)}
            className="pointer-events-none absolute top-0 left-0 max-w-[40%]"
            key={income.name}
            muted="text-zinc-700 dark:text-zinc-300"
            name={income.name}
            style={{
              transform: `translate(${BAR + 9}px, ${inflow[i].y + inflow[i].h / 2 - 17}px)`,
            }}
          />
        ))}
        <Amount
          amount={money(saved)}
          className="pointer-events-none absolute top-0 left-0"
          name={savingsLabel}
          style={{
            transform: `translate(${end + BAR + 9}px, ${(outflow.at(-1)?.y ?? 0) + (outflow.at(-1)?.h ?? 0) / 2 - 17}px)`,
          }}
        />
        {categories.map((category, i) => {
          const block = outflow[i];
          const tall = Math.max(ROW, block.h + GAP - 2);
          return (
            <div
              aria-label={`${category.name} a month`}
              aria-orientation="vertical"
              aria-valuemax={spend[i] + Math.max(0, saved)}
              aria-valuemin={0}
              aria-valuenow={spend[i]}
              aria-valuetext={`${money(spend[i])}, leaves ${money(saved)} to save`}
              className={cn(
                "group absolute top-0 left-0 flex touch-none items-center rounded-xl outline-none ring-zinc-400 focus-visible:ring-2",
                held === i ? "cursor-grabbing" : "cursor-ns-resize"
              )}
              key={category.name}
              onKeyDown={(event) => key(event, i)}
              onLostPointerCapture={() => setHeld(null)}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                grab.current = { y: event.clientY, amount: spend[i] };
                setHeld(i);
              }}
              onPointerMove={(event) => move(event, i)}
              role="slider"
              style={{
                width: gutter + BAR + 6,
                height: tall,
                transform: `translate(${end - 6}px, ${block.y + block.h / 2 - tall / 2}px)`,
              }}
              tabIndex={0}
            >
              <Amount
                amount={money(spend[i])}
                className="ml-[27px] min-w-0"
                name={category.name}
              />
              {/* Says which way it goes without spending any room at rest. */}
              <svg
                aria-hidden="true"
                className={cn(
                  "mr-1 ml-auto shrink-0 transition-colors duration-150",
                  held === i
                    ? "text-zinc-900 dark:text-zinc-100"
                    : "text-zinc-300 group-hover:text-zinc-500 dark:text-zinc-700 dark:group-hover:text-zinc-400"
                )}
                fill="none"
                height="16"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.5"
                viewBox="0 0 10 16"
                width="10"
              >
                <path d="M1 5l4-4 4 4M1 11l4 4 4-4" />
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Amount({
  name,
  amount,
  muted = MUTED,
  className,
  ...props
}: ComponentProps<"span"> & { name: string; amount: string; muted?: string }) {
  return (
    <span className={cn("block", className)} {...props}>
      <span className="block truncate font-medium text-sm tabular-nums leading-[18px]">
        {amount}
      </span>
      <span className={cn("block truncate text-xs leading-4", muted)}>
        {name}
      </span>
    </span>
  );
}
