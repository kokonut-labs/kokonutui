"use client";

/**
 * @author: @kokonutui
 * @description: AI Change List
 * @version: 1.0.0
 * @date: 2026-12-28
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Undo2 } from "lucide-react";
import { motion, useInView, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface AIChange {
  id: string;
  /** What changed, in plain words. */
  label: string;
}

/** Where a part of the page stands: as it was, or as it is now. */
export interface PartState {
  before: boolean;
  /** True while the person is pointing at its row. */
  active: boolean;
}

export interface AIChangeListProps
  extends Omit<ComponentProps<"div">, "children" | "title"> {
  /** The changes, in the order they were made. A demo runs when omitted. */
  changes?: AIChange[];
  /** One line above the list. */
  title?: string;
  /** Changes the person has put back. */
  undone?: string[];
  onUndoneChange?: (ids: string[]) => void;
  /** Draws the page that changed. Ask it how to show each part. */
  children?: (part: (id: string) => PartState) => ReactNode;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const ALL = "*";

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/70 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-white/70 dark:focus-visible:ring-offset-zinc-900";

/** Everything a button needs to do something only while it is held. */
function holdProps(start: () => void, stop: () => void) {
  const isHoldKey = (event: KeyboardEvent) =>
    event.key === " " || event.key === "Enter";
  return {
    onBlur: stop,
    onContextMenu: (event: { preventDefault: () => void }) =>
      event.preventDefault(),
    onKeyDown: (event: KeyboardEvent) => {
      if (isHoldKey(event)) {
        event.preventDefault();
        if (!event.repeat) {
          start();
        }
      }
    },
    onKeyUp: (event: KeyboardEvent) => {
      if (isHoldKey(event)) {
        stop();
      }
    },
    onPointerCancel: stop,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button === 0) {
        event.currentTarget.setPointerCapture(event.pointerId);
        start();
      }
    },
    onPointerUp: stop,
  };
}

export default function AIChangeList({
  changes: changesProp,
  title,
  undone: undoneProp,
  onUndoneChange,
  children,
  className,
  ...props
}: AIChangeListProps) {
  const isDemo = changesProp === undefined;
  const changes = changesProp ?? DEMO_CHANGES;
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { amount: 0.5, once: true });
  const demoMade = useDemoProgress(isDemo && inView, changes.length);
  const made = isDemo ? demoMade : changes.length;
  const working = made < changes.length;

  const [ownUndone, setOwnUndone] = useState<string[]>([]);
  const undone = undoneProp ?? ownUndone;
  const [held, setHeld] = useState<string | null>(null);
  const [pointed, setPointed] = useState<string | null>(null);

  const toggle = (id: string) => {
    const next = undone.includes(id)
      ? undone.filter((other) => other !== id)
      : [...undone, id];
    setOwnUndone(next);
    onUndoneChange?.(next);
  };

  const part = (id: string): PartState => {
    const at = changes.findIndex((change) => change.id === id);
    return {
      before: at >= made || held === id || held === ALL || undone.includes(id),
      active: held === id || pointed === id,
    };
  };

  const kept = changes.length - undone.length;
  const heading =
    title ??
    (kept === 0
      ? "Everything is back as it was"
      : `${kept} change${kept === 1 ? "" : "s"} to your listing`);

  return (
    <div
      className={cn(
        "@container mx-auto w-full max-w-[560px] rounded-[28px] bg-white p-3 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_2px_rgb(0_0_0/0.05),0_18px_44px_-24px_rgb(0_0_0/0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.04),0_18px_44px_-24px_rgb(0_0_0/0.9)]",
        className
      )}
      data-state={held ? "before" : "now"}
      ref={root}
      {...props}
    >
      <div className="relative">
        {children ? children(part) : <Listing part={part} />}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-3 left-3 rounded-full bg-zinc-950 px-2.5 py-1 font-medium text-[12px] text-white transition-opacity duration-150 dark:bg-white dark:text-zinc-950",
            held ? "opacity-100" : "opacity-0"
          )}
        >
          Before
        </span>
      </div>

      <div className="px-3 pt-5 pb-1">
        <output className="block font-medium text-[15px] text-zinc-950 dark:text-white">
          {working ? "Updating your listing" : heading}
        </output>
      </div>

      <ul>
        {changes.map((change, i) => {
          const isUndone = undone.includes(change.id);
          return (
            <motion.li
              animate={i < made ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
              className="relative flex items-center"
              inert={i >= made}
              initial={isDemo ? { opacity: 0, y: 6 } : false}
              key={change.id}
              transition={{ duration: 0.32, ease: EASE_OUT }}
            >
              <button
                aria-label={`${change.label}. Hold to see it before.`}
                aria-pressed={held === change.id}
                className={cn(
                  "group flex min-h-12 min-w-0 flex-1 touch-manipulation select-none items-center gap-3 rounded-2xl py-2 pr-14 pl-3 text-left text-[14px] leading-snug transition-colors duration-150 [-webkit-touch-callout:none] hover:bg-zinc-950/[0.04] dark:hover:bg-white/[0.05]",
                  held === change.id &&
                    "bg-zinc-950/[0.06] dark:bg-white/[0.08]",
                  isUndone
                    ? "text-zinc-400 dark:text-zinc-500"
                    : "text-zinc-800 dark:text-zinc-200",
                  FOCUS
                )}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") {
                    setPointed(change.id);
                  }
                }}
                onPointerLeave={() => setPointed(null)}
                type="button"
                {...holdProps(
                  () => setHeld(change.id),
                  () => setHeld(null)
                )}
              >
                <Tick undone={isUndone} />
                <span
                  className={cn(
                    "text-pretty decoration-zinc-300 dark:decoration-zinc-600",
                    isUndone && "line-through"
                  )}
                >
                  {change.label}
                </span>
              </button>
              <button
                aria-label={
                  isUndone
                    ? `Make this change again: ${change.label}`
                    : `Undo: ${change.label}`
                }
                aria-pressed={isUndone}
                className={cn(
                  "absolute right-2 flex size-8 items-center justify-center rounded-full transition-colors duration-150 after:absolute after:-inset-1.5 hover:bg-zinc-950/[0.06] hover:text-zinc-950 dark:hover:bg-white/[0.08] dark:hover:text-white",
                  isUndone
                    ? "text-zinc-950 dark:text-white"
                    : "text-zinc-400 dark:text-zinc-500",
                  FOCUS
                )}
                onClick={() => toggle(change.id)}
                type="button"
              >
                <Undo2
                  aria-hidden="true"
                  className={cn(
                    "size-4 transition-[scale] duration-200 ease-out",
                    isUndone && "-scale-x-100"
                  )}
                />
              </button>
            </motion.li>
          );
        })}
      </ul>

      <button
        aria-pressed={held === ALL}
        className={cn(
          "mt-3 flex h-12 w-full touch-manipulation select-none items-center justify-center rounded-2xl font-medium text-[14px] transition-colors duration-150 [-webkit-touch-callout:none] disabled:opacity-40",
          held === ALL
            ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
            : "bg-zinc-100 text-zinc-900 hover:bg-zinc-200/70 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700/70",
          FOCUS
        )}
        disabled={working}
        type="button"
        {...holdProps(
          () => setHeld(ALL),
          () => setHeld(null)
        )}
      >
        Hold to see it before
      </button>
    </div>
  );
}

/** A tick that is drawn when the change lands, and undrawn when it goes. */
function Tick({ undone }: { undone: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="size-4 shrink-0"
      fill="none"
      viewBox="0 0 16 16"
    >
      <path
        className={cn(
          "stroke-emerald-600 transition-[stroke-dashoffset,opacity] duration-300 ease-out dark:stroke-emerald-400",
          undone && "opacity-0 duration-150"
        )}
        d="M2.75 8.6 6.4 12.25 13.25 4.5"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={undone ? 1.05 : 0}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
      />
      <path
        className={cn(
          "stroke-zinc-300 transition-opacity duration-150 dark:stroke-zinc-600",
          undone ? "opacity-100" : "opacity-0"
        )}
        d="M4 8h8"
        strokeLinecap="round"
        strokeWidth={2}
      />
    </svg>
  );
}

/** Two versions of one part, stacked, so swapping them moves nothing. */
export function Swap({
  state,
  before,
  now,
  className,
}: {
  state: PartState;
  before: ReactNode;
  now: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative grid", className)}>
      {[before, now].map((version, i) => {
        const on = state.before === (i === 0);
        return (
          <div
            aria-hidden={!on}
            className={cn(
              "transition-[opacity,filter] duration-200 ease-out [grid-area:1/1] motion-reduce:transition-none",
              on ? "opacity-100 blur-0" : "opacity-0 blur-[3px]"
            )}
            // biome-ignore lint/suspicious/noArrayIndexKey: always before, then now
            key={i}
          >
            {version}
          </div>
        );
      })}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -inset-x-2 -inset-y-1 rounded-[10px] shadow-[inset_0_0_0_1.5px] shadow-teal-600 transition-opacity duration-150 dark:shadow-teal-400",
          state.active ? "opacity-100" : "opacity-0"
        )}
      />
    </div>
  );
}

/* Demo: a shop listing the assistant tidied up. */

const DEMO_CHANGES: AIChange[] = [
  { id: "photo", label: "Swapped the photo for one of the whole set" },
  { id: "name", label: "Named it what people search for" },
  { id: "price", label: "Lowered the price by €8 for January" },
  { id: "text", label: "Cut the description down to two lines" },
];

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?w=640&h=760&fit=crop&q=75`;
const OLD_PHOTO = photo("1514228742587-6b1558fcca3d");
const NEW_PHOTO = photo("1610701596007-11502861dcfa");

function Listing({ part }: { part: (id: string) => PartState }) {
  const cover = part("photo");
  return (
    <div className="flex h-[232px] overflow-hidden rounded-[18px] bg-zinc-50 dark:bg-zinc-800/60">
      <div className="relative w-[42%] shrink-0">
        {[OLD_PHOTO, NEW_PHOTO].map((src, i) => (
          // biome-ignore lint/performance/noImgElement: fixed-size demo photo
          <img
            alt={i === 0 ? "One white mug" : "Five stoneware cups"}
            aria-hidden={cover.before !== (i === 0)}
            className={cn(
              "absolute inset-0 size-full object-cover transition-opacity duration-200 ease-out motion-reduce:transition-none",
              i === 1 && cover.before ? "opacity-0" : "opacity-100"
            )}
            draggable={false}
            height={760}
            key={src}
            src={src}
            width={640}
          />
        ))}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-1 rounded-[14px] shadow-[inset_0_0_0_1.5px] shadow-teal-600 transition-opacity duration-150",
            cover.active ? "opacity-100" : "opacity-0"
          )}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2.5 @[440px]:px-6 px-4">
        <Swap
          before={<ListingName>Mug V2 white</ListingName>}
          now={<ListingName>Stoneware cups, set of five</ListingName>}
          state={part("name")}
        />
        <Swap
          before={<ListingPrice>€56</ListingPrice>}
          className="self-start"
          now={<ListingPrice>€48</ListingPrice>}
          state={part("price")}
        />
        <Swap
          before={
            <ListingText>
              Our ceramic drinkware is made using a traditional process which
              gives every item its own character and finish.
            </ListingText>
          }
          now={
            <ListingText>
              Thrown by hand in Porto. Safe in the dishwasher.
            </ListingText>
          }
          state={part("text")}
        />
      </div>
    </div>
  );
}

function ListingName({ children }: { children: ReactNode }) {
  return (
    <p className="text-balance font-semibold @[440px]:text-[20px] text-[18px] text-zinc-950 leading-tight tracking-[-0.02em] dark:text-white">
      {children}
    </p>
  );
}

function ListingPrice({ children }: { children: ReactNode }) {
  return (
    <p className="font-medium text-[16px] text-zinc-950 tabular-nums dark:text-white">
      {children}
    </p>
  );
}

function ListingText({ children }: { children: ReactNode }) {
  return (
    <p className="text-pretty text-[13px] text-zinc-600 leading-normal dark:text-zinc-400">
      {children}
    </p>
  );
}

/** Lands the demo's changes one by one, so you see each one happen. */
function useDemoProgress(playing: boolean, total: number) {
  const [made, setMade] = useState(0);
  const still = useReducedMotion();
  useEffect(() => {
    if (!playing || made >= total) {
      return;
    }
    const id = setTimeout(
      () => setMade(still ? total : made + 1),
      made === 0 ? 700 : 850
    );
    return () => clearTimeout(id);
  }, [playing, made, total, still]);
  return made;
}
