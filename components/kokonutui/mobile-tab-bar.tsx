"use client";

/**
 * @author: @dorianbaffier
 * @description: Mobile Tab Bar
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  Bell,
  Bookmark,
  House,
  type LucideIcon,
  MessageCircle,
  User,
} from "lucide-react";
import {
  type AnimationPlaybackControls,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface MobileTab {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Unread count shown on the icon. */
  badge?: number;
}

export interface MobileTabBarProps
  extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  tabs?: MobileTab[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Text color of the selected tab. */
  accent?: string;
}

const DEFAULT_TABS: MobileTab[] = [
  { id: "home", label: "Home", icon: House },
  { id: "saved", label: "Saved", icon: Bookmark },
  { id: "chat", label: "Chat", icon: MessageCircle, badge: 3 },
  { id: "alerts", label: "Alerts", icon: Bell },
  { id: "you", label: "You", icon: User },
];

/** Bar padding in px: Tailwind `1.5`. */
const PAD = 6;
/** Movement before a tap turns into a slide. */
const DRAG_START = 6;
const SETTLE = { type: "spring", stiffness: 480, damping: 40 } as const;

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

/** Past an end the plate follows less with every pixel. */
function rubberBand(p: number, last: number) {
  if (p < 0) {
    return -(1 - 1 / (-p * 0.55 + 1)) * 0.5;
  }
  if (p > last) {
    return last + (1 - 1 / ((p - last) * 0.55 + 1)) * 0.5;
  }
  return p;
}

interface Drag {
  id: number;
  startX: number;
  startP: number;
  slot: number;
  moved: boolean;
  lastX: number;
  lastT: number;
  velocity: number;
}

/**
 * A tab bar you can tap or slide a thumb across. The plate colors whatever
 * is under it, so an icon fills in as the plate passes over it.
 */
export default function MobileTabBar({
  tabs = DEFAULT_TABS,
  value,
  defaultValue,
  onValueChange,
  accent = "text-orange-600 dark:text-orange-400",
  className,
  ...props
}: MobileTabBarProps) {
  const [inner, setInner] = useState(defaultValue ?? tabs[0]?.id);
  const current = value ?? inner;
  const index = Math.max(
    tabs.findIndex((t) => t.id === current),
    0
  );
  const last = tabs.length - 1;
  const reduced = useReducedMotion();

  // The plate's place in tabs: 0 is the first, 1.5 is between the second and
  // the third. A drag, a tap and the icon colors all read this one number.
  const place = useMotionValue(index);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const drag = useRef<Drag | null>(null);
  const swallowClick = useRef(false);

  const plateX = useTransform(place, (p) => `${p * 100}%`);
  const left = useTransform(
    place,
    (p) => `calc(${PAD}px + (100% - ${PAD * 2}px) * ${p / tabs.length})`
  );
  const right = useTransform(
    place,
    (p) =>
      `calc(${PAD}px + (100% - ${PAD * 2}px) * ${(tabs.length - 1 - p) / tabs.length})`
  );
  const clip = useMotionTemplate`inset(${PAD}px ${right} ${PAD}px ${left} round 22px)`;

  const settle = (to: number, velocity = 0) => {
    anim.current?.stop();
    anim.current = animate(
      place,
      to,
      reduced ? { duration: 0 } : { ...SETTLE, velocity }
    );
  };

  const settleRef = useRef(settle);
  settleRef.current = settle;
  useEffect(() => {
    if (!drag.current) {
      settleRef.current(index);
    }
  }, [index]);

  const select = (i: number, velocity = 0) => {
    const tab = tabs[i];
    if (!tab) {
      return;
    }
    settle(i, velocity);
    if (tab.id !== current) {
      setInner(tab.id);
      onValueChange?.(tab.id);
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || drag.current) {
      return;
    }
    swallowClick.current = false;
    drag.current = {
      id: e.pointerId,
      startX: e.clientX,
      startP: place.get(),
      slot: (e.currentTarget.offsetWidth - PAD * 2) / tabs.length,
      moved: false,
      lastX: e.clientX,
      lastT: e.timeStamp,
      velocity: 0,
    };
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) {
      return;
    }
    const dx = e.clientX - d.startX;
    if (!d.moved) {
      if (Math.abs(dx) < DRAG_START) {
        return;
      }
      d.moved = true;
      d.startP = place.get();
      d.startX = e.clientX;
      anim.current?.stop();
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    const dt = Math.max(e.timeStamp - d.lastT, 1);
    d.velocity = ((e.clientX - d.lastX) / dt) * 1000;
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
    place.set(rubberBand(d.startP + dx / d.slot, last));
  };

  const onPointerEnd = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) {
      return;
    }
    drag.current = null;
    if (!d.moved) {
      return;
    }
    swallowClick.current = true;
    // A thumb that rested before letting go placed the plate, it didn't throw it.
    const v = e.timeStamp - d.lastT > 90 ? 0 : d.velocity / d.slot;
    select(clamp(Math.round(place.get() + v * 0.08), 0, last), v);
  };

  const cell =
    "flex h-13 min-w-0 flex-1 flex-col items-center justify-center gap-1";

  return (
    <nav
      aria-label="Main"
      {...props}
      className={cn(
        "relative w-full max-w-sm touch-pan-y select-none rounded-[28px] bg-white p-1.5 [-webkit-tap-highlight-color:transparent]",
        "shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_2px_4px_rgba(0,0,0,0.04),0_12px_32px_-12px_rgba(0,0,0,0.18)]",
        "dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]",
        className
      )}
      onPointerCancel={onPointerEnd}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
    >
      <motion.span
        aria-hidden
        className="absolute inset-y-1.5 left-1.5 rounded-[22px] bg-zinc-100 dark:bg-zinc-800"
        style={{
          width: `calc((100% - ${PAD * 2}px) / ${tabs.length})`,
          x: plateX,
        }}
      />
      <div className="relative flex">
        {tabs.map((tab, i) => (
          <button
            aria-current={tab.id === current ? "page" : undefined}
            className={cn(
              cell,
              "touch-manipulation rounded-[22px] text-zinc-500 outline-none transition-colors duration-150 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:text-zinc-400 dark:focus-visible:ring-zinc-500 dark:hover:text-zinc-100"
            )}
            key={tab.id}
            onClick={() => {
              if (swallowClick.current) {
                swallowClick.current = false;
                return;
              }
              select(i);
            }}
            type="button"
          >
            <tab.icon aria-hidden className="size-[22px]" strokeWidth={1.75} />
            <span className="max-w-full truncate px-1 font-medium text-[11px] leading-none">
              {tab.label}
            </span>
            {tab.badge ? (
              <span className="sr-only">{tab.badge} unread</span>
            ) : null}
          </button>
        ))}
      </div>
      {/* The same row, filled in, seen only through the plate. */}
      <motion.div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 flex bg-zinc-100 p-1.5 dark:bg-zinc-800",
          accent
        )}
        style={{ clipPath: clip }}
      >
        {tabs.map((tab) => (
          <span className={cell} key={tab.id}>
            <tab.icon
              className="size-[22px]"
              fill="currentColor"
              fillOpacity={0.22}
              strokeWidth={2}
            />
            <span className="max-w-full truncate px-1 font-medium text-[11px] leading-none">
              {tab.label}
            </span>
          </span>
        ))}
      </motion.div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 flex p-1.5"
      >
        {tabs.map((tab) => (
          <span className="relative flex-1" key={tab.id}>
            {tab.badge ? (
              <span className="absolute top-1 left-1/2 ml-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 font-semibold text-[10px] text-white tabular-nums ring-2 ring-white dark:ring-zinc-900">
                {tab.badge}
              </span>
            ) : null}
          </span>
        ))}
      </div>
    </nav>
  );
}
