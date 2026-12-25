"use client";

/**
 * @author: @dorianbaffier
 * @description: Kitchen Display
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  MotionConfig,
  motion,
  useMotionTemplate,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { type Order, useBoardDrag } from "@/hooks/use-board-drag";
import { cn } from "@/lib/utils";

export interface TicketItem {
  qty: number;
  name: string;
  note?: string;
}

export interface Ticket {
  id: string;
  /** Where it goes: a table, or a name for takeaway. */
  place: string;
  items: TicketItem[];
  /** Seconds since it was ordered. */
  age: number;
}

export interface TicketColumn {
  id: string;
  title: string;
  tickets: Ticket[];
  /** The clock stops here. */
  done?: boolean;
}

export interface KitchenDisplayProps
  extends Omit<ComponentProps<"div">, "children"> {
  columns?: TicketColumn[];
  /** Seconds until a ticket is late. */
  lateAfter?: number;
  onTicketMove?: (id: string, column: string, index: number) => void;
}

const DEMO: TicketColumn[] = [
  {
    id: "new",
    title: "New",
    tickets: [
      {
        id: "118",
        place: "Table 9",
        age: 48,
        items: [
          { qty: 2, name: "Tonkotsu ramen", note: "one no egg" },
          { qty: 1, name: "Gyoza" },
        ],
      },
      {
        id: "119",
        place: "Takeaway, Lina",
        age: 12,
        items: [
          { qty: 1, name: "Katsu curry" },
          { qty: 1, name: "Miso soup" },
        ],
      },
    ],
  },
  {
    id: "cooking",
    title: "Cooking",
    tickets: [
      {
        id: "115",
        place: "Table 4",
        age: 652,
        items: [
          { qty: 1, name: "Bibimbap", note: "extra spicy" },
          { qty: 1, name: "Korean fried chicken" },
          { qty: 2, name: "Pickles" },
        ],
      },
      {
        id: "117",
        place: "Table 2",
        age: 286,
        items: [
          { qty: 3, name: "Shoyu ramen" },
          { qty: 1, name: "Edamame" },
        ],
      },
    ],
  },
  {
    id: "ready",
    title: "Ready",
    done: true,
    tickets: [
      {
        id: "114",
        place: "Table 7",
        age: 421,
        items: [
          { qty: 2, name: "Bulgogi bowl" },
          { qty: 2, name: "Barley tea" },
        ],
      },
    ],
  },
];

/** The strip on top goes green, orange, then red, and grey once it is done. */
const stripColor = (heat: number, done?: boolean) => {
  if (done) {
    return "bg-zinc-300";
  }
  if (heat >= 1) {
    return "bg-red-600";
  }
  return heat > 0.6 ? "bg-orange-500" : "bg-emerald-600";
};

const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// The torn bottom edge.
const TORN: CSSProperties = {
  maskImage:
    "linear-gradient(#000 0 0), conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg)",
  maskSize: "100% calc(100% - 6px), 12px 6px",
  maskPosition: "top, bottom",
  maskRepeat: "no-repeat, repeat-x",
};

function TicketPaper({
  ticket,
  age,
  late,
  done,
  struck,
  onStrike,
}: {
  ticket: Ticket;
  age: number;
  late: number;
  done?: boolean;
  struck: Set<number>;
  onStrike?: (index: number) => void;
}) {
  const heat = Math.min(1, age / late);
  const isLate = !done && heat >= 1;
  return (
    <div
      className="bg-[#fbf9f3] pb-4 text-[#1d1b16] dark:bg-[#e4e1d8]"
      style={TORN}
    >
      <div className="h-1.5 bg-black/5">
        <div
          className={cn(
            "h-full origin-left transition-[scale,background-color] duration-1000 ease-linear",
            stripColor(heat, done)
          )}
          style={{ scale: `${heat} 1` }}
        />
      </div>
      <div className="flex items-baseline justify-between px-3.5 pt-3">
        <span className="font-semibold text-2xl tabular-nums tracking-tight">
          {ticket.id}
        </span>
        <span
          className={cn(
            "font-medium text-sm tabular-nums",
            isLate ? "text-red-700" : "text-[#1d1b16]/75"
          )}
          suppressHydrationWarning
        >
          {clock(age)}
        </span>
      </div>
      <p className="px-3.5 text-[#1d1b16]/65 text-[13px]">{ticket.place}</p>
      <ul className="mx-1.5 mt-2.5 border-[#1d1b16]/15 border-t border-dashed pt-1.5">
        {ticket.items.map((item, i) => {
          const off = done || struck.has(i);
          return (
            <li key={item.name}>
              <button
                aria-pressed={off}
                className="flex min-h-8 w-full cursor-pointer items-baseline gap-2 rounded-md px-2 py-1 text-left text-sm outline-none hover:bg-black/[0.04] focus-visible:ring-2 focus-visible:ring-black/40 disabled:cursor-[inherit] disabled:hover:bg-transparent"
                data-no-drag={done ? undefined : ""}
                disabled={done}
                onClick={() => onStrike?.(i)}
                type="button"
              >
                <span className="w-4 shrink-0 font-semibold tabular-nums">
                  {item.qty}
                </span>
                <span
                  className={cn(
                    "transition-opacity duration-150",
                    off && "opacity-45"
                  )}
                >
                  <span
                    className="bg-[length:0%_1.5px] bg-[linear-gradient(currentColor,currentColor)] bg-[position:0_55%] bg-no-repeat transition-[background-size] duration-250 ease-out data-off:bg-[length:100%_1.5px] motion-reduce:transition-none"
                    data-off={off || undefined}
                  >
                    {item.name}
                  </span>
                  {item.note ? (
                    <span className="block text-[13px] text-red-700">
                      {item.note}
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Swings from its top edge like paper on a clip, then comes to rest. */
function Hanging({ children, moved }: { children: ReactNode; moved: number }) {
  const swing = useSpring(0, { stiffness: 120, damping: 7, mass: 0.8 });
  const first = useRef(true);
  // biome-ignore lint/correctness/useExhaustiveDependencies: swings again each time it lands
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    swing.jump(moved);
    swing.set(0);
  }, [moved]);
  return (
    <motion.div style={{ rotate: swing, transformOrigin: "50% -6px" }}>
      {children}
    </motion.div>
  );
}

export default function KitchenDisplay({
  columns = DEMO,
  lateAfter = 600,
  onTicketMove,
  className,
  ...props
}: KitchenDisplayProps) {
  const byId = useMemo(
    () => new Map(columns.flatMap((c) => c.tickets).map((t) => [t.id, t])),
    [columns]
  );
  const initial: Order = Object.fromEntries(
    columns.map((c) => [c.id, c.tickets.map((t) => t.id)])
  );
  const [ticks, setTicks] = useState(0);
  const [stopped, setStopped] = useState<Record<string, number>>({});
  const [struck, setStruck] = useState<Record<string, number[]>>({});
  const [landed, setLanded] = useState<{ id: string; swing: number }>({
    id: "",
    swing: 0,
  });
  const doneIds = new Set(columns.filter((c) => c.done).map((c) => c.id));

  const { order, lift, x, y, said, columnRef, cardProps } = useBoardDrag({
    initial,
    label: (id) => `Order ${id}`,
    columnLabel: (id) => columns.find((c) => c.id === id)?.title ?? id,
    onMove: (id, column, index) => {
      setLanded((l) => ({ id, swing: l.swing > 0 ? -5 : 5 }));
      setStopped((s) => {
        const { [id]: _, ...rest } = s;
        return doneIds.has(column) ? { ...rest, [id]: s[id] ?? ticks } : rest;
      });
      onTicketMove?.(id, column, index);
    },
  });

  useEffect(() => {
    const t = setInterval(() => setTicks((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const pull = useSpring(
    useTransform(useVelocity(x), [-1400, 1400], [16, -16]),
    { stiffness: 170, damping: 12 }
  );
  const transform = useMotionTemplate`translate(${x}px, ${y}px) rotate(${pull}deg)`;

  const paper = (id: string, column: string) => {
    const ticket = byId.get(id);
    if (!ticket) {
      return null;
    }
    const done = doneIds.has(column);
    return (
      <TicketPaper
        age={ticket.age + (done ? (stopped[id] ?? 0) : ticks)}
        done={done}
        late={lateAfter}
        onStrike={(i) =>
          setStruck((s) => {
            const now = s[id] ?? [];
            return {
              ...s,
              [id]: now.includes(i) ? now.filter((k) => k !== i) : [...now, i],
            };
          })
        }
        struck={new Set(struck[id])}
        ticket={ticket}
      />
    );
  };
  const holding =
    lift && Object.keys(order).find((k) => order[k].includes(lift.id));

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn("w-full text-zinc-900 dark:text-zinc-100", className)}
        {...props}
      >
        <div
          className="overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:none]"
          data-board
        >
          <div
            className="grid min-w-[720px] gap-4"
            style={{
              gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))`,
            }}
          >
            {columns.map((c) => (
              <section
                aria-label={c.title}
                className="min-w-0"
                key={c.id}
                ref={columnRef(c.id)}
              >
                <header className="flex items-baseline gap-2 px-1 pb-3">
                  <h3 className="font-medium text-sm">{c.title}</h3>
                  <span className="text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
                    {order[c.id].length}
                  </span>
                </header>
                {/* The rail. */}
                <div
                  aria-hidden
                  className={cn(
                    "relative z-10 h-4 rounded-full bg-[linear-gradient(#e6e7ea,#fafafa_30%,#b9bcc3_75%,#d5d7dc)] shadow-[0_0_0_1px_rgb(0_0_0/0.14),0_3px_6px_-2px_rgb(0_0_0/0.3)] dark:bg-[linear-gradient(#5c5e66,#8a8d97_30%,#3a3b41_75%,#55575f)] dark:shadow-[0_0_0_1px_rgb(0_0_0/0.6),0_3px_6px_-2px_rgb(0_0_0/0.8)]",
                    holding === c.id &&
                      lift?.by === "pointer" &&
                      "brightness-110"
                  )}
                />
                <ul className="relative -mt-1.5 flex min-h-[430px] flex-col gap-3 px-2">
                  {order[c.id].map((id) => {
                    const lifted = lift?.id === id;
                    const slot = lifted && lift.by === "pointer";
                    return (
                      <motion.li
                        key={id}
                        layout={slot ? false : "position"}
                        transition={{
                          type: "spring",
                          visualDuration: 0.3,
                          bounce: 0.15,
                        }}
                      >
                        <div
                          {...cardProps(id)}
                          className={cn(
                            "cursor-grab touch-manipulation select-none rounded-sm outline-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-zinc-900/60 focus-visible:ring-offset-2 dark:focus-visible:ring-white dark:focus-visible:ring-offset-black",
                            slot && "opacity-0",
                            lifted &&
                              lift.by === "keys" &&
                              "ring-2 ring-orange-500 focus-visible:ring-orange-500"
                          )}
                        >
                          <Hanging
                            moved={landed.id === id && !lift ? landed.swing : 0}
                          >
                            <div className="drop-shadow-[0_1px_1px_rgb(0_0_0/0.18)] filter dark:drop-shadow-none">
                              {paper(id, c.id)}
                            </div>
                          </Hanging>
                        </div>
                      </motion.li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </div>
        <p aria-live="assertive" className="sr-only">
          {said}
        </p>
        {lift?.by === "pointer" && holding
          ? createPortal(
              <motion.div
                className="pointer-events-none fixed top-0 left-0 z-50 drop-shadow-[0_14px_18px_rgb(0_0_0/0.28)]"
                style={{
                  transform,
                  width: lift.width,
                  transformOrigin: "50% 0",
                }}
              >
                {paper(lift.id, holding)}
              </motion.div>,
              document.body
            )
          : null}
      </div>
    </MotionConfig>
  );
}
