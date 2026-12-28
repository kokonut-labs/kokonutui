"use client";

/**
 * @author: @dorianbaffier
 * @description: Kanban Board
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  animate,
  MotionConfig,
  motion,
  useMotionTemplate,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
} from "react";
import { createPortal } from "react-dom";
import { type Order, useBoardDrag } from "@/hooks/use-board-drag";
import { cn } from "@/lib/utils";

const RIBBON = 84;

/** A Notionists portrait by Zoish (CC0), drawn by DiceBear from the name. */
const face = (name: string, image?: string) =>
  image
    ? `url(${image})`
    : `url(https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=96&backgroundColor=e5e5e5)`;

export interface Deal {
  id: string;
  company: string;
  note: string;
  owner: string;
  /** URL of the owner's photo. Without one a portrait is drawn. */
  image?: string;
  value: number;
  /** Days since it last moved. */
  days: number;
}

export interface Stage {
  id: string;
  title: string;
  /** The chance a deal here closes, 0 to 1. Weighs the forecast. */
  odds: number;
  /** Any CSS colour. */
  color: string;
}

export interface KanbanBoardProps
  extends Omit<ComponentProps<"div">, "children"> {
  title?: string;
  stages?: Stage[];
  deals?: Record<string, Deal[]>;
  currency?: string;
  locale?: string;
  onCardMove?: (id: string, stage: string, index: number) => void;
}

const STAGES: Stage[] = [
  { id: "lead", title: "Lead", odds: 0.1, color: "#38bdf8" },
  { id: "demo", title: "Demo", odds: 0.35, color: "#2dd4bf" },
  { id: "proposal", title: "Proposal", odds: 0.6, color: "#34d399" },
  { id: "won", title: "Won", odds: 1, color: "#059669" },
];

const DEALS: Record<string, Deal[]> = {
  lead: [
    {
      id: "d1",
      company: "Harbor Clinics",
      note: "42 seats, moving off spreadsheets",
      owner: "Maya Chen",
      value: 9600,
      days: 1,
    },
    {
      id: "d2",
      company: "Tidewater",
      note: "Asked for a security review",
      owner: "Theo Laurent",
      value: 14_400,
      days: 3,
    },
    {
      id: "d3",
      company: "Osei Studio",
      note: "Came from a referral",
      owner: "Maya Chen",
      value: 2800,
      days: 6,
    },
  ],
  demo: [
    {
      id: "d4",
      company: "Fable Press",
      note: "Demo on Tuesday with ops",
      owner: "Ines Okafor",
      value: 26_000,
      days: 2,
    },
    {
      id: "d5",
      company: "Pavilion Foods",
      note: "Wants the API first",
      owner: "Jonas Reiter",
      value: 7200,
      days: 4,
    },
  ],
  proposal: [
    {
      id: "d6",
      company: "Lumen Grid",
      note: "Legal has the contract",
      owner: "Ines Okafor",
      value: 18_500,
      days: 9,
    },
    {
      id: "d7",
      company: "Kite & Co",
      note: "Yearly plan, 15% off",
      owner: "Theo Laurent",
      value: 5400,
      days: 2,
    },
  ],
  won: [
    {
      id: "d8",
      company: "Mosaic",
      note: "Kickoff in January",
      owner: "Maya Chen",
      value: 12_000,
      days: 0,
    },
  ],
};

/** Counts to the next value. */
function Count({
  value,
  format,
}: {
  value: number;
  format: (n: number) => string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const now = useRef(value);
  useEffect(() => {
    const c = animate(now.current, value, {
      duration: 0.5,
      ease: [0.23, 1, 0.32, 1],
      onUpdate: (v) => {
        now.current = v;
        if (ref.current) {
          ref.current.textContent = format(v);
        }
      },
    });
    return () => c.stop();
  }, [value, format]);
  return <span ref={ref}>{format(value)}</span>;
}

/** The money in each stage, as one band that thins and swells. */
function Ribbon({ values, colors }: { values: number[]; colors: string[] }) {
  const id = useId();
  const path = useRef<SVGPathElement>(null);
  const shown = useRef(values);
  const n = values.length;

  const draw = (list: number[]) => {
    const max = Math.max(...list, 1);
    const tall = (v: number) => 5 + (v / max) * (RIBBON - 14);
    const xs = [0, ...list.map((_, i) => ((i + 0.5) / n) * 1000), 1000];
    const hs = [tall(list[0]), ...list.map(tall), tall(list[n - 1])].map(
      (h) => h / 2
    );
    const mid = RIBBON / 2;
    const side = (sign: 1 | -1, back: boolean) => {
      const idx = xs.map((_, i) => (back ? xs.length - 1 - i : i));
      return idx
        .slice(1)
        .map((i, k) => {
          const p = idx[k];
          const half = (xs[p] + xs[i]) / 2;
          return `C${half} ${mid + sign * hs[p]} ${half} ${mid + sign * hs[i]} ${xs[i]} ${mid + sign * hs[i]}`;
        })
        .join("");
    };
    return `M0 ${mid - hs[0]}${side(-1, false)}L1000 ${mid + tall(list[n - 1]) / 2}${side(1, true)}Z`;
  };

  const key = values.join();
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for the values
  useEffect(() => {
    const from = shown.current;
    const c = animate(0, 1, {
      type: "spring",
      visualDuration: 0.45,
      bounce: 0.25,
      onUpdate: (t) => {
        const now = values.map((v, i) =>
          Math.max(0, from[i] + (v - from[i]) * t)
        );
        shown.current = now;
        path.current?.setAttribute("d", draw(now));
      },
    });
    return () => c.stop();
  }, [key]);

  return (
    <svg
      aria-hidden="true"
      className="block w-full"
      height={RIBBON}
      preserveAspectRatio="none"
      viewBox={`0 0 1000 ${RIBBON}`}
    >
      <defs>
        <linearGradient id={id}>
          {colors.map((c, i) => (
            <stop key={c} offset={(i + 0.5) / n} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <path d={draw(shown.current)} fill={`url(#${id})`} ref={path} />
    </svg>
  );
}

function Card({ deal, format }: { deal: Deal; format: (n: number) => string }) {
  return (
    <>
      <span className="flex items-baseline justify-between gap-3">
        <span className="truncate font-medium text-sm">{deal.company}</span>
        <span className="shrink-0 font-medium text-sm tabular-nums">
          {format(deal.value)}
        </span>
      </span>
      <span className="mt-1 line-clamp-2 text-[13px] text-zinc-500 leading-snug dark:text-zinc-400">
        {deal.note}
      </span>
      <span className="mt-3 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <span
          aria-hidden
          className="size-5 rounded-full bg-cover bg-zinc-200 outline-1 outline-black/10 -outline-offset-1 dark:outline-white/10"
          style={{ backgroundImage: face(deal.owner, deal.image) }}
        />
        {deal.owner.split(" ")[0]}
        <span
          className={cn(
            "ml-auto tabular-nums",
            deal.days > 7 && "text-rose-600 dark:text-rose-400"
          )}
        >
          {deal.days === 0 ? "Today" : `${deal.days}d`}
        </span>
      </span>
    </>
  );
}

const CARD =
  "block w-full select-none rounded-2xl bg-white p-3.5 text-left dark:bg-zinc-800";

function Lifted({
  children,
  x,
  y,
  width,
}: {
  children: ReactNode;
  x: ReturnType<typeof useBoardDrag>["x"];
  y: ReturnType<typeof useBoardDrag>["y"];
  width: number;
}) {
  // It leans into the throw and comes back level when it slows down.
  const lean = useSpring(useTransform(useVelocity(x), [-1600, 1600], [-7, 7]), {
    stiffness: 260,
    damping: 26,
  });
  const transform = useMotionTemplate`translate(${x}px, ${y}px) rotate(${lean}deg)`;
  return createPortal(
    <motion.div
      className="pointer-events-none fixed top-0 left-0 z-50"
      style={{ transform, width }}
    >
      <div
        className={cn(
          CARD,
          "cursor-grabbing shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_18px_40px_-12px_rgb(0_0_0/0.35)] dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_18px_40px_-12px_rgb(0_0_0/0.8)]"
        )}
      >
        {children}
      </div>
    </motion.div>,
    document.body
  );
}

export default function KanbanBoard({
  title = "Q1 pipeline",
  stages = STAGES,
  deals = DEALS,
  currency = "USD",
  locale = "en-US",
  onCardMove,
  className,
  ...props
}: KanbanBoardProps) {
  const byId = useMemo(
    () =>
      new Map(
        Object.values(deals)
          .flat()
          .map((d) => [d.id, d])
      ),
    [deals]
  );
  const initial: Order = Object.fromEntries(
    stages.map((s) => [s.id, (deals[s.id] ?? []).map((d) => d.id)])
  );
  const { order, lift, x, y, said, columnRef, cardProps } = useBoardDrag({
    initial,
    label: (id) => byId.get(id)?.company ?? "Card",
    columnLabel: (id) => stages.find((s) => s.id === id)?.title ?? id,
    onMove: onCardMove,
  });
  const format = useMemo(() => {
    const f = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    });
    return (n: number) => f.format(n);
  }, [locale, currency]);

  const sums = stages.map((s) =>
    order[s.id].reduce((t, id) => t + (byId.get(id)?.value ?? 0), 0)
  );
  const forecast = stages.reduce((t, s, i) => t + sums[i] * s.odds, 0);
  const held = lift?.by === "pointer" ? byId.get(lift.id) : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn(
          "w-full rounded-3xl bg-zinc-100 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100",
          className
        )}
        {...props}
      >
        <div className="flex items-end justify-between px-5 pt-5">
          <h3 className="font-medium text-sm">{title}</h3>
          <p className="text-right text-sm text-zinc-500 dark:text-zinc-400">
            Forecast{" "}
            <span className="ml-1 font-semibold text-xl text-zinc-900 tabular-nums tracking-tight dark:text-zinc-100">
              <Count format={format} value={forecast} />
            </span>
          </p>
        </div>
        <div
          className="overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:none]"
          data-board
        >
          <div className="min-w-[820px] px-2 md:min-w-[760px]">
            <div className="mt-2 px-1">
              <div className="overflow-hidden rounded-2xl">
                <Ribbon colors={stages.map((s) => s.color)} values={sums} />
              </div>
            </div>
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))`,
              }}
            >
              {stages.map((s, i) => (
                <section
                  aria-label={s.title}
                  className="min-w-0 px-1 pb-2"
                  key={s.id}
                  ref={columnRef(s.id)}
                >
                  <header className="flex items-baseline gap-2 px-2.5 pt-2 pb-3">
                    <h4 className="font-medium text-sm">{s.title}</h4>
                    <span className="text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
                      {order[s.id].length}
                    </span>
                    <span className="ml-auto text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
                      <Count format={format} value={sums[i]} />
                    </span>
                  </header>
                  <ul className="relative flex min-h-80 flex-col gap-2">
                    {order[s.id].map((id) => {
                      const deal = byId.get(id);
                      if (!deal) {
                        return null;
                      }
                      const lifted = lift?.id === id;
                      const slot = lifted && lift.by === "pointer";
                      return (
                        <motion.li
                          key={id}
                          layout={slot ? false : "position"}
                          transition={{
                            type: "spring",
                            visualDuration: 0.28,
                            bounce: 0.1,
                          }}
                        >
                          <div
                            {...cardProps(id)}
                            className={cn(
                              CARD,
                              "cursor-grab touch-manipulation outline-none transition-shadow duration-150 [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-zinc-900/50 dark:focus-visible:ring-white/60",
                              slot
                                ? "bg-zinc-200/70 text-transparent dark:bg-zinc-800/50 [&>*]:invisible"
                                : "shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_2px_rgb(0_0_0/0.05)] hover:shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_3px_8px_-2px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.06)] dark:hover:shadow-[0_0_0_1px_rgb(255_255_255/0.16)]",
                              lifted &&
                                lift.by === "keys" &&
                                "ring-2 ring-emerald-500 focus-visible:ring-emerald-500"
                            )}
                          >
                            <Card deal={deal} format={format} />
                          </div>
                        </motion.li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </div>
        <p aria-live="assertive" className="sr-only">
          {said}
        </p>
        {held && lift ? (
          <Lifted width={lift.width} x={x} y={y}>
            <Card deal={held} format={format} />
          </Lifted>
        ) : null}
      </div>
    </MotionConfig>
  );
}
