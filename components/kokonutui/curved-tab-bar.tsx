"use client";

/**
 * @author: @dorianbaffier
 * @description: Curved Tab Bar
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  CalendarDays,
  House,
  type LucideIcon,
  Search,
  Ticket,
} from "lucide-react";
import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  useVelocity,
} from "motion/react";
import {
  type ComponentProps,
  useEffect,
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

export interface CurvedTabBarProps
  extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  tabs?: MobileTab[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Background of the raised ball. The icon on it is white. */
  accent?: string;
}

const DEFAULT_TABS: MobileTab[] = [
  { id: "home", label: "Home", icon: House },
  { id: "search", label: "Search", icon: Search },
  { id: "trips", label: "Trips", icon: Ticket },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
];

const HEIGHT = 68;
const PAD = 22;
const CORNER = 26;
const BALL = 48;
/** Half the width of the notch where it meets the top edge. */
const NOTCH = 44;
const NOTCH_DEPTH = 33;
/** How far an icon rises to sit in the ball. */
const LIFT = 25;
const MOVE = { type: "spring", stiffness: 260, damping: 26 } as const;

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

/** The bar's outline with a notch at `x`. Corners give way near the ends. */
function outline(width: number, x: number, depth: number) {
  const a = x - NOTCH;
  const b = x + NOTCH;
  const l = clamp(a, 6, CORNER);
  const r = clamp(width - b, 6, CORNER);
  const d = NOTCH_DEPTH * depth;
  return [
    `M0 ${l}`,
    `Q0 0 ${l} 0`,
    `L${Math.max(a, l)} 0`,
    `C${a + 16} 0 ${x - 28} ${d} ${x} ${d}`,
    `C${x + 28} ${d} ${b - 16} 0 ${Math.min(b, width - r)} 0`,
    `L${width - r} 0`,
    `Q${width} 0 ${width} ${r}`,
    `L${width} ${HEIGHT - CORNER}`,
    `Q${width} ${HEIGHT} ${width - CORNER} ${HEIGHT}`,
    `L${CORNER} ${HEIGHT}`,
    `Q0 ${HEIGHT} 0 ${HEIGHT - CORNER}`,
    "Z",
  ].join("");
}

interface TabButtonProps {
  tab: MobileTab;
  selected: boolean;
  center: number;
  slot: number;
  x: MotionValue<number>;
  lift: MotionValue<number>;
  onSelect: () => void;
}

/** One tab. Its icon rises as the notch comes under it. */
function TabButton({
  tab,
  selected,
  center,
  slot,
  x,
  lift,
  onSelect,
}: TabButtonProps) {
  const near = useTransform(x, (v) => {
    const t = clamp(1 - Math.abs(v - center) / (slot * 0.62), 0, 1);
    return t * t * (3 - 2 * t);
  });
  const y = useTransform(() => -LIFT * near.get() * lift.get());
  const resting = useTransform(near, (n) => 1 - clamp(n * 2, 0, 1));

  return (
    <button
      aria-current={selected ? "page" : undefined}
      className={cn(
        "relative flex min-w-0 flex-1 touch-manipulation flex-col items-center rounded-2xl pt-3.5 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500",
        selected
          ? "text-zinc-900 dark:text-zinc-50"
          : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      )}
      onClick={onSelect}
      type="button"
    >
      <motion.span className="relative size-[22px]" style={{ y }}>
        <motion.span className="absolute inset-0" style={{ opacity: resting }}>
          <tab.icon aria-hidden className="size-[22px]" strokeWidth={1.75} />
        </motion.span>
        <motion.span
          className="absolute inset-0 text-white"
          style={{ opacity: near }}
        >
          <tab.icon aria-hidden className="size-[22px]" strokeWidth={2} />
        </motion.span>
      </motion.span>
      <span className="mt-1.5 max-w-full truncate px-1 font-medium text-[11px] leading-none">
        {tab.label}
      </span>
    </button>
  );
}

/**
 * A bottom navigation bar with a notch that runs to the tab you tap. The
 * ball dips while it travels and comes up under the new icon.
 */
export default function CurvedTabBar({
  tabs = DEFAULT_TABS,
  value,
  defaultValue,
  onValueChange,
  accent = "bg-rose-600",
  className,
  ...props
}: CurvedTabBarProps) {
  const [inner, setInner] = useState(defaultValue ?? tabs[0]?.id);
  const current = value ?? inner;
  const index = Math.max(
    tabs.findIndex((t) => t.id === current),
    0
  );
  const reduced = useReducedMotion();
  const rowRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(343);
  const slot = (width - PAD * 2) / tabs.length;
  const target = PAD + slot * (index + 0.5);

  const x = useMotionValue(target);
  const speed = useVelocity(x);
  // Everything else is read off `x`: the ball sinks with speed.
  const lift = useTransform(
    speed,
    (v) => 1 - Math.min(Math.abs(v) / 1500, 0.7)
  );
  const path = useTransform(() =>
    outline(width, x.get(), 0.3 + 0.7 * lift.get())
  );
  const ballX = useTransform(x, (v) => v - BALL / 2);
  const ballY = useTransform(lift, (l) => (1 - l) * 34);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) {
      return;
    }
    const measure = () => setWidth(row.offsetWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  const shown = useRef({ index, width });
  useEffect(() => {
    const resized = shown.current.width !== width;
    shown.current = { index, width };
    if (resized || reduced) {
      x.jump(target);
      return;
    }
    const controls = animate(x, target, MOVE);
    return () => controls.stop();
  }, [index, width, target, reduced, x]);

  return (
    <nav
      aria-label="Main"
      {...props}
      className={cn(
        "relative w-full max-w-sm select-none pt-7 [-webkit-tap-highlight-color:transparent]",
        className
      )}
    >
      <div className="relative" ref={rowRef} style={{ height: HEIGHT }}>
        <motion.span
          aria-hidden
          className={cn("absolute -top-6 left-0 rounded-full", accent)}
          style={{ width: BALL, height: BALL, x: ballX, y: ballY }}
        />
        <svg
          aria-hidden="true"
          className="absolute inset-0 overflow-visible fill-white stroke-black/[0.07] drop-shadow-[0_10px_20px_rgba(0,0,0,0.1)] dark:fill-zinc-900 dark:stroke-white/10 dark:drop-shadow-none"
          height={HEIGHT}
          width={width}
        >
          <motion.path d={path} />
        </svg>
        <div className="absolute inset-0 flex" style={{ paddingInline: PAD }}>
          {tabs.map((tab, i) => (
            <TabButton
              center={PAD + slot * (i + 0.5)}
              key={tab.id}
              lift={lift}
              onSelect={() => {
                setInner(tab.id);
                if (tab.id !== current) {
                  onValueChange?.(tab.id);
                }
              }}
              selected={i === index}
              slot={slot}
              tab={tab}
              x={x}
            />
          ))}
        </div>
      </div>
    </nav>
  );
}
