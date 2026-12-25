"use client";

/**
 * @author: @dorianbaffier
 * @description: Collapsing Tab Bar
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  Bike,
  House,
  type LucideIcon,
  ReceiptText,
  Search,
  UtensilsCrossed,
} from "lucide-react";
import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface MobileTab {
  id: string;
  label: string;
  icon: LucideIcon;
}

export interface CollapsingTabBarProps
  extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  tabs?: MobileTab[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** The element that scrolls. Leave it out to follow the page. */
  scrollRef?: RefObject<HTMLElement | null>;
  /** Something live to keep in reach: an order, a song, a call. */
  accessory?: ReactNode;
  /** The round button on the right, which never folds. */
  action?: { label: string; icon: LucideIcon; onClick?: () => void };
}

const DEFAULT_TABS: MobileTab[] = [
  { id: "home", label: "Home", icon: House },
  { id: "food", label: "Browse", icon: UtensilsCrossed },
  { id: "orders", label: "Orders", icon: ReceiptText },
];

const BAR = 60;
const GAP = 8;
const INSET = 5;
/** Scroll this far one way before the bar folds or unfolds. */
const INTENT = 24;
const FOLD = { type: "spring", stiffness: 340, damping: 34 } as const;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1);

const SURFACE =
  "bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_2px_4px_rgba(0,0,0,0.04),0_12px_28px_-10px_rgba(0,0,0,0.2)] dark:bg-zinc-800 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1),0_12px_28px_-10px_rgba(0,0,0,0.6)]";
const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500";

/** The default accessory: an order on its way. */
function OrderOnItsWay() {
  return (
    <span className="flex h-full min-w-0 items-center gap-3 pr-4 pl-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lime-300 text-zinc-900">
        <Bike aria-hidden className="size-[18px]" strokeWidth={2} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-[13px] text-zinc-900 leading-tight dark:text-zinc-50">
          Arriving in 8 min
        </span>
        <span className="block truncate text-[12px] text-zinc-500 leading-tight dark:text-zinc-400">
          Hand-pulled noodles
        </span>
      </span>
    </span>
  );
}

interface FoldTabProps {
  tab: MobileTab;
  index: number;
  active: number;
  count: number;
  folded: boolean;
  t: MotionValue<number>;
  width: MotionValue<number>;
  onSelect: () => void;
}

function FoldTab({
  tab,
  index,
  active,
  count,
  folded,
  t,
  width,
  onSelect,
}: FoldTabProps) {
  const selected = index === active;
  const slot = useTransform(
    () => (width.get() - BAR - GAP - INSET * 2) / count
  );
  const x = useTransform(() => mix(index * slot.get(), 0, t.get()));
  const w = useTransform(() => mix(slot.get(), BAR - INSET * 2, t.get()));
  const others = useTransform(t, (v) => clamp01(1 - v * 2.2));
  const iconY = useTransform(t, (v) => clamp01(v) * 8);

  return (
    <motion.button
      aria-current={selected ? "page" : undefined}
      aria-expanded={selected && folded ? false : undefined}
      aria-label={selected && folded ? `${tab.label}, show tabs` : undefined}
      className={cn(
        "absolute top-[5px] bottom-[5px] left-[5px] flex touch-manipulation flex-col items-center justify-center gap-1 rounded-full transition-colors duration-150",
        FOCUS,
        selected
          ? "z-10 text-zinc-900 dark:text-zinc-50"
          : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100",
        folded && !selected && "pointer-events-none"
      )}
      onClick={onSelect}
      style={{ x, width: w, opacity: selected ? 1 : others }}
      tabIndex={folded && !selected ? -1 : undefined}
      type="button"
    >
      {selected ? (
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full bg-zinc-100 dark:bg-zinc-700"
          style={{ opacity: others }}
        />
      ) : null}
      <motion.span className="relative" style={{ y: iconY }}>
        <tab.icon
          aria-hidden
          className="size-[22px]"
          fill={selected ? "currentColor" : "none"}
          fillOpacity={0.16}
          strokeWidth={selected ? 2 : 1.75}
        />
      </motion.span>
      <motion.span
        className="relative font-medium text-[11px] leading-none"
        style={{ opacity: others }}
      >
        {tab.label}
      </motion.span>
    </motion.button>
  );
}

/**
 * A tab bar that gets out of the way. Scrolling down folds the tabs into the
 * current one and the live strip above drops into the space it leaves;
 * scrolling up, or tapping the tab, brings everything back.
 */
export default function CollapsingTabBar({
  tabs = DEFAULT_TABS,
  value,
  defaultValue,
  onValueChange,
  scrollRef,
  accessory = <OrderOnItsWay />,
  action = { label: "Search", icon: Search },
  className,
  ref,
  ...props
}: CollapsingTabBarProps) {
  const [inner, setInner] = useState(defaultValue ?? tabs[0]?.id);
  const current = value ?? inner;
  const active = Math.max(
    tabs.findIndex((tab) => tab.id === current),
    0
  );
  const [folded, setFolded] = useState(false);
  const reduced = useReducedMotion();
  const navRef = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => navRef.current as HTMLElement, []);

  const width = useMotionValue(340);
  // 0 is the open bar, 1 the folded one. Every size below is mixed from it.
  const t = useMotionValue(0);
  const tabsWidth = useTransform(() =>
    mix(width.get() - BAR - GAP, BAR, t.get())
  );
  const stripX = useTransform(t, (v) => mix(0, BAR + GAP, v));
  const stripY = useTransform(t, (v) => mix(-(BAR + GAP), 0, v));
  const stripWidth = useTransform(() =>
    mix(width.get(), width.get() - (BAR + GAP) * 2, t.get())
  );

  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) {
      return;
    }
    const measure = () => width.set(nav.offsetWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [width]);

  useEffect(() => {
    const controls = animate(
      t,
      folded ? 1 : 0,
      reduced ? { duration: 0 } : FOLD
    );
    return () => controls.stop();
  }, [folded, reduced, t]);

  const { scrollY } = useScroll(scrollRef ? { container: scrollRef } : {});
  const turn = useRef({ at: 0, last: 0 });
  useMotionValueEvent(scrollY, "change", (y) => {
    const s = turn.current;
    // Count from the point where the direction last changed.
    const down = y > s.last;
    if (down !== s.last > s.at) {
      s.at = s.last;
    }
    s.last = y;
    if (y < INTENT) {
      setFolded(false);
    } else if (Math.abs(y - s.at) > INTENT) {
      setFolded(down);
    }
  });

  return (
    <nav
      aria-label="Main"
      {...props}
      className={cn(
        "relative w-full max-w-sm select-none [-webkit-tap-highlight-color:transparent]",
        className
      )}
      ref={navRef}
      style={{ height: BAR, ...props.style }}
    >
      {accessory ? (
        <motion.div
          className={cn(
            "absolute top-0 left-0 overflow-hidden rounded-full",
            SURFACE
          )}
          style={{ height: BAR, x: stripX, y: stripY, width: stripWidth }}
        >
          {accessory}
        </motion.div>
      ) : null}
      <motion.div
        className={cn(
          "absolute top-0 left-0 overflow-hidden rounded-full",
          SURFACE
        )}
        onFocus={(e) => {
          if (e.target.matches(":focus-visible")) {
            setFolded(false);
          }
        }}
        style={{ height: BAR, width: tabsWidth }}
      >
        {tabs.map((tab, i) => (
          <FoldTab
            active={active}
            count={tabs.length}
            folded={folded}
            index={i}
            key={tab.id}
            onSelect={() => {
              setFolded(false);
              turn.current.at = turn.current.last;
              if (tab.id !== current) {
                setInner(tab.id);
                onValueChange?.(tab.id);
              }
            }}
            t={t}
            tab={tab}
            width={width}
          />
        ))}
      </motion.div>
      <button
        aria-label={action.label}
        className={cn(
          "absolute top-0 right-0 flex touch-manipulation items-center justify-center rounded-full text-zinc-700 transition-colors duration-150 hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white",
          SURFACE,
          FOCUS
        )}
        onClick={action.onClick}
        style={{ width: BAR, height: BAR }}
        type="button"
      >
        <action.icon aria-hidden className="size-[22px]" strokeWidth={1.75} />
      </button>
    </nav>
  );
}
