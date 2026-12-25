"use client";

import { MotionConfig, motion, useMotionTemplate } from "motion/react";
import {
  type ComponentProps,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { type Order, useBoardDrag } from "./use-board-drag";

const FOLD = 52;
/** Folded columns get slimmer when the board itself is narrow. */
const FOLD_SLIM = 40;
const SLIM = 480;
const GAP = 8;
/** An open column never gets narrower than this. */
const OPEN_MIN = 216;
/** How long a card is held over a folded column before it opens. */
const DWELL = 260;

/** A Notionists portrait by Zoish (CC0), drawn by DiceBear from the name. */
const face = (name: string) =>
  `url(https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=96&backgroundColor=e5e5e5)`;
const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=480&h=280&fit=crop&q=70`;

export interface BoardCard {
  id: string;
  title: string;
  /** Image URL. Folded columns show it as a thumbnail. */
  cover: string;
  owner: string;
  due: string;
}

export interface BoardColumn {
  id: string;
  title: string;
  /** Tailwind classes for the count badge. */
  tint: string;
  cards: BoardCard[];
}

export interface KanbanBoardProps
  extends Omit<ComponentProps<"div">, "children"> {
  columns?: BoardColumn[];
  /** The columns open at first, most important last. */
  defaultOpen?: string[];
  onCardMove?: (id: string, column: string, index: number) => void;
}

const DEMO: BoardColumn[] = [
  {
    id: "ideas",
    title: "Ideas",
    tint: "bg-violet-500 text-white",
    cards: [
      {
        id: "p1",
        title: "What a roaster listens for at first crack",
        cover: photo("1447933601403-0c6688de566e"),
        owner: "Maya Chen",
        due: "Jan 28",
      },
      {
        id: "p2",
        title: "Five cafés to work from in Lyon",
        cover: photo("1554118811-1e0d58224f24"),
        owner: "Theo Laurent",
        due: "Feb 2",
      },
      {
        id: "p3",
        title: "The case for smaller cups",
        cover: photo("1514432324607-a09d9b4aefdd"),
        owner: "Ines Okafor",
        due: "Feb 6",
      },
    ],
  },
  {
    id: "writing",
    title: "Writing",
    tint: "bg-orange-600 text-white",
    cards: [
      {
        id: "p4",
        title: "How to taste coffee like a buyer",
        cover: photo("1495474472287-4d71bcdd2085"),
        owner: "Ines Okafor",
        due: "Jan 14",
      },
      {
        id: "p5",
        title: "A morning at the wholesale market",
        cover: photo("1501339847302-ac426a4a7cbb"),
        owner: "Jonas Reiter",
        due: "Jan 16",
      },
    ],
  },
  {
    id: "editing",
    title: "Editing",
    tint: "bg-rose-600 text-white",
    cards: [
      {
        id: "p6",
        title: "Latte art, step by step",
        cover: photo("1509042239860-f550ce710b93"),
        owner: "Maya Chen",
        due: "Jan 9",
      },
      {
        id: "p7",
        title: "Beans that travel well",
        cover: photo("1511920170033-f8396924c348"),
        owner: "Theo Laurent",
        due: "Jan 11",
      },
    ],
  },
  {
    id: "scheduled",
    title: "Scheduled",
    tint: "bg-sky-600 text-white",
    cards: [
      {
        id: "p8",
        title: "Our new shop on rue Oberkampf",
        cover: photo("1453614512568-c4024d13c247"),
        owner: "Jonas Reiter",
        due: "Jan 5",
      },
    ],
  },
  {
    id: "live",
    title: "Live",
    tint: "bg-emerald-600 text-white",
    cards: [
      {
        id: "p9",
        title: "Working from a café, politely",
        cover: photo("1521017432531-fbd92d768814"),
        owner: "Maya Chen",
        due: "Dec 22",
      },
      {
        id: "p10",
        title: "Filter, moka or French press?",
        cover: photo("1442512595331-e89e73853f31"),
        owner: "Ines Okafor",
        due: "Dec 18",
      },
      {
        id: "p11",
        title: "Meet the grower: Finca El Mirador",
        cover: photo("1498804103079-a6351b050096"),
        owner: "Theo Laurent",
        due: "Dec 11",
      },
    ],
  },
];

const MOVE =
  "duration-350 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:duration-0";

/**
 * One card in both shapes. Folding only changes its box: the words keep the
 * open width, so they never reflow while the column moves.
 */
function CardBody({
  card,
  open,
  textWidth,
}: {
  card: BoardCard;
  open: boolean;
  textWidth: number;
}) {
  return (
    <>
      <span
        className={cn(
          "block shrink-0 bg-center bg-cover outline-1 outline-black/10 -outline-offset-1 transition-[height,border-radius] dark:outline-white/10",
          MOVE,
          open ? "h-24 rounded-[12px]" : "h-9 rounded-[10px]"
        )}
        style={{ backgroundImage: `url(${card.cover})` }}
      />
      <span
        className={cn(
          "grid transition-[grid-template-rows,opacity]",
          MOVE,
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <span className="block overflow-hidden">
          <span
            className="block px-1.5 pt-2.5 pb-1.5"
            style={{ width: textWidth }}
          >
            <span className="line-clamp-2 font-medium text-sm leading-5">
              {card.title}
            </span>
            <span className="mt-2.5 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <span
                aria-hidden
                className="size-5 rounded-full bg-cover bg-zinc-200 outline-1 outline-black/10 -outline-offset-1 dark:outline-white/10"
                style={{ backgroundImage: face(card.owner) }}
              />
              {card.owner.split(" ")[0]}
              <span className="ml-auto whitespace-nowrap tabular-nums">
                {card.due}
              </span>
            </span>
          </span>
        </span>
      </span>
    </>
  );
}

export default function KanbanBoard({
  columns = DEMO,
  defaultOpen = ["editing", "writing"],
  onCardMove,
  className,
  ...props
}: KanbanBoardProps) {
  const byId = useMemo(
    () => new Map(columns.flatMap((c) => c.cards).map((c) => [c.id, c])),
    [columns]
  );
  const [initial] = useState<Order>(() =>
    Object.fromEntries(columns.map((c) => [c.id, c.cards.map((d) => d.id)]))
  );
  // Most recent last. The ones that fit are open, the rest fold.
  const [recent, setRecent] = useState(defaultOpen);
  const [width, setWidth] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const dwell = useRef<{
    column: string | null;
    timer?: ReturnType<typeof setTimeout>;
  }>({ column: null });

  useEffect(() => {
    const el = root.current;
    if (!el) {
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width)
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(dwell.current.timer);
    };
  }, []);

  const n = columns.length;
  const slim = width > 0 && width < SLIM;
  const folded = slim ? FOLD_SLIM : FOLD;
  const spare = width - GAP * (n - 1);
  const fits = width
    ? Math.min(
        n,
        Math.max(1, Math.floor((spare - folded * n) / (OPEN_MIN - folded)))
      )
    : 2;
  const most = Math.min(fits, 3);
  const open = new Set(recent.slice(-most));
  const openWidth = width
    ? (spare - folded * (n - open.size)) / open.size
    : OPEN_MIN;

  const show = (id: string) =>
    setRecent((r) => [...r.filter((i) => i !== id), id]);

  const { order, lift, x, y, said, columnRef, cardProps } = useBoardDrag({
    initial,
    label: (id) => byId.get(id)?.title ?? "Card",
    columnLabel: (id) => columns.find((c) => c.id === id)?.title ?? id,
    onMove: onCardMove,
    onHoverColumn: (column) => {
      const d = dwell.current;
      if (d.column === column) {
        return;
      }
      clearTimeout(d.timer);
      d.column = column;
      if (column) {
        d.timer = setTimeout(() => show(column), DWELL);
      }
    },
  });
  const transform = useMotionTemplate`translate(${x}px, ${y}px)`;
  const held = lift?.by === "pointer" ? byId.get(lift.id) : undefined;
  const textWidth = Math.max(0, openWidth - (slim ? 20 : 28));

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn("w-full text-zinc-900 dark:text-zinc-100", className)}
        ref={root}
        {...props}
      >
        <div className="flex h-[476px]" style={{ gap: GAP }}>
          {columns.map((c) => {
            const isOpen = open.has(c.id);
            const ids = order[c.id];
            const under = lift && ids.includes(lift.id);
            return (
              <section
                aria-label={c.title}
                className={cn(
                  "relative flex min-w-0 flex-col overflow-hidden rounded-[22px] transition-[flex-basis,background-color]",
                  MOVE,
                  under
                    ? "bg-zinc-200 dark:bg-zinc-800"
                    : "bg-zinc-100 dark:bg-zinc-900"
                )}
                key={c.id}
                ref={columnRef(c.id)}
                style={{
                  flex: `0 0 ${isOpen ? `${openWidth}px` : `${folded}px`}`,
                }}
              >
                <button
                  aria-expanded={isOpen}
                  className="group/head flex h-13 shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-[22px] text-left outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/50 focus-visible:ring-inset dark:focus-visible:ring-white/60"
                  onClick={() =>
                    isOpen && open.size > 1
                      ? setRecent((r) => r.filter((i) => i !== c.id))
                      : show(c.id)
                  }
                  style={{ paddingInline: (folded - 24) / 2 }}
                  type="button"
                >
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full font-semibold text-xs tabular-nums",
                      c.tint
                    )}
                  >
                    {ids.length}
                  </span>
                  <span
                    className={cn(
                      "font-medium text-sm transition-opacity duration-200",
                      !isOpen && "opacity-0"
                    )}
                  >
                    {c.title}
                  </span>
                </button>
                <ul
                  className={cn(
                    "relative flex min-h-0 flex-1 flex-col gap-2 pb-2",
                    slim ? "px-1" : "px-2",
                    isOpen
                      ? "overflow-y-auto [scrollbar-width:none]"
                      : "overflow-hidden"
                  )}
                >
                  {ids.map((id) => {
                    const card = byId.get(id);
                    if (!card) {
                      return null;
                    }
                    const lifted = lift?.id === id;
                    const slot = lifted && lift.by === "pointer";
                    return (
                      <motion.li
                        className="shrink-0"
                        key={id}
                        layout={lift && !slot ? "position" : false}
                        transition={{
                          type: "spring",
                          visualDuration: 0.28,
                          bounce: 0.1,
                        }}
                      >
                        <div
                          {...cardProps(id)}
                          aria-label={isOpen ? undefined : card.title}
                          className={cn(
                            "cursor-grab touch-manipulation select-none rounded-[16px] outline-none transition-[padding,background-color,box-shadow] [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-zinc-900/50 dark:focus-visible:ring-white/60",
                            MOVE,
                            isOpen
                              ? "bg-white p-1.5 shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_2px_rgb(0_0_0/0.05)] dark:bg-zinc-800 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.06)]"
                              : "p-0",
                            slot && "opacity-35",
                            lifted &&
                              lift.by === "keys" &&
                              "ring-2 ring-orange-500 focus-visible:ring-orange-500"
                          )}
                        >
                          <CardBody
                            card={card}
                            open={isOpen}
                            textWidth={textWidth}
                          />
                        </div>
                      </motion.li>
                    );
                  })}
                  <li
                    aria-hidden
                    className={cn(
                      "pointer-events-none mt-auto self-center py-2 text-[13px] text-zinc-600 transition-opacity duration-200 [writing-mode:vertical-rl] dark:text-zinc-400",
                      isOpen && "absolute bottom-0 opacity-0"
                    )}
                  >
                    {c.title}
                  </li>
                </ul>
              </section>
            );
          })}
        </div>
        <p aria-live="assertive" className="sr-only">
          {said}
        </p>
        {held && lift
          ? createPortal(
              <motion.div
                className="pointer-events-none fixed top-0 left-0 z-50"
                style={{ transform }}
              >
                <div
                  className="rotate-2 rounded-[16px] bg-white p-1.5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_18px_40px_-12px_rgb(0_0_0/0.4)] dark:bg-zinc-800 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_18px_40px_-12px_rgb(0_0_0/0.8)]"
                  style={{ width: Math.max(lift.width, 160) }}
                >
                  <CardBody
                    card={held}
                    open
                    textWidth={Math.max(lift.width, 160) - 12}
                  />
                </div>
              </motion.div>,
              document.body
            )
          : null}
      </div>
    </MotionConfig>
  );
}
