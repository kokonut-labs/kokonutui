"use client";

/**
 * @author: @dorianbaffier
 * @description: Sidebar
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  CalendarDays,
  House,
  Inbox,
  Layers,
  type LucideIcon,
  Settings,
  Users,
} from "lucide-react";
import {
  type AnimationPlaybackControls,
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface SidebarItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  /** Background for a letter tile, used when there is no icon. */
  tile?: string;
  badge?: number;
}

export interface SidebarSection {
  title?: string;
  items: SidebarItem[];
}

export interface SidebarProps
  extends Omit<ComponentProps<"div">, "defaultValue"> {
  sections?: SidebarSection[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Starting width in px. */
  defaultWidth?: number;
  /** Start as a rail of icons. */
  defaultFolded?: boolean;
  onFoldedChange?: (folded: boolean) => void;
  user?: { name: string; plan: string };
  /** The page beside the sidebar. Leave it out to see a sample inbox. */
  children?: ReactNode;
}

const DEFAULT_SECTIONS: SidebarSection[] = [
  {
    items: [
      { id: "home", label: "Home", icon: House },
      { id: "inbox", label: "Inbox", icon: Inbox, badge: 4 },
      { id: "calendar", label: "Calendar", icon: CalendarDays },
      { id: "people", label: "People", icon: Users },
      { id: "library", label: "Library", icon: Layers },
    ],
  },
  {
    title: "Projects",
    items: [
      { id: "atlas", label: "Atlas redesign", tile: "bg-orange-600" },
      {
        id: "summer",
        label: "Summer campaign",
        tile: "bg-emerald-600",
        badge: 2,
      },
      { id: "podcast", label: "Podcast season 3", tile: "bg-violet-600" },
    ],
  },
];

const RAIL = 60;
/** The narrowest a sidebar with labels gets. */
const MIN = 188;
const MAX = 340;
/** Let go under this and it folds. */
const FOLD_AT = 128;
const SETTLE = { type: "spring", stiffness: 420, damping: 40 } as const;

const clamp = (v: number, min: number, max: number) =>
  Math.min(Math.max(v, min), max);

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500";

const MAIL = [
  ["Noor Haddad", "The new landing copy is ready for a look", "9:41"],
  ["Tomas Lind", "Moved the review to Thursday, same room", "9:12"],
  ["Ines Moreau", "Three photos left to pick from Lisbon", "8:55"],
  ["Jun Park", "Budget approved, you can book the studio", "Mon"],
  ["Rosa Vega", "Notes from the call with Northwind", "Mon"],
];

/**
 * A Notionists face by Zoish (CC0), drawn by DiceBear from the name. It sits
 * over the initials, so they still show if the image can't load.
 */
const face = (name: string) =>
  `url(https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=96&backgroundColor=e5e5e5)`;

function Face({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-200 font-medium text-[10px] text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
        className
      )}
    >
      {name
        .split(" ")
        .map((word) => word[0])
        .join("")}
      <span
        className="absolute inset-0 rounded-full bg-center bg-cover outline-1 outline-black/10 -outline-offset-1 dark:outline-white/10"
        style={{ backgroundImage: face(name) }}
      />
    </span>
  );
}

/** What fills the page until you pass your own. */
function SamplePage({ title }: { title: string }) {
  return (
    <div className="px-5 py-6 sm:px-7">
      <p className="truncate font-semibold text-[20px] text-zinc-950 tracking-tight dark:text-zinc-50">
        {title}
      </p>
      <ul className="mt-4 flex flex-col">
        {MAIL.map(([name, text, time]) => (
          <li
            className="flex h-16 items-center gap-3 border-zinc-100 border-t dark:border-white/[0.06]"
            key={name}
          >
            <Face className="size-9" name={name} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-[14px] text-zinc-900 dark:text-zinc-100">
                {name}
              </span>
              <span className="block truncate text-[13px] text-zinc-600 dark:text-zinc-400">
                {text}
              </span>
            </span>
            <span className="text-[12px] text-zinc-500 tabular-nums dark:text-zinc-400">
              {time}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A window whose divider sits where the sidebar's edge is, drag included. */
function FoldIcon({ open }: { open: MotionValue<number> }) {
  const x = useTransform(open, [0, 1], [7, 10.5]);
  return (
    <svg
      aria-hidden="true"
      className="size-[18px]"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="1.75"
      viewBox="0 0 24 24"
    >
      <rect height="16" rx="4" width="19" x="2.5" y="4" />
      <motion.path d="M0 4v16" style={{ x }} />
    </svg>
  );
}

interface RowProps {
  item: SidebarItem;
  active: boolean;
  rail: boolean;
  /** 0 as a rail of icons, 1 with room for the labels. */
  open: MotionValue<number>;
  labels: MotionValue<number>;
  onSelect: () => void;
  onHint: (el: HTMLElement | null, label: string) => void;
}

/** Shows a row's name beside the rail, where its label has no room. */
const hintProps = (
  label: string,
  rail: boolean,
  onHint: RowProps["onHint"]
) => ({
  onBlur: () => onHint(null, ""),
  onFocus: (e: FocusEvent<HTMLElement>) => {
    if (rail && e.currentTarget.matches(":focus-visible")) {
      onHint(e.currentTarget, label);
    }
  },
  onPointerEnter: (e: PointerEvent<HTMLElement>) => {
    if (rail && e.pointerType === "mouse") {
      onHint(e.currentTarget, label);
    }
  },
  onPointerLeave: () => onHint(null, ""),
});

const ROW =
  "relative flex h-9 w-full cursor-pointer items-center overflow-hidden rounded-xl text-left text-[14px] transition-colors duration-150 focus-visible:ring-inset";
const IDLE =
  "text-zinc-600 hover:bg-zinc-900/[0.04] hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-50";

function Row({ item, active, rail, open, labels, onSelect, onHint }: RowProps) {
  // The count is pinned to the right edge, so the edge carries it in; near
  // the icon it climbs to the corner.
  const badgeY = useTransform(open, [0, 0.4], [-9, 0]);
  const badgeX = useTransform(open, [0, 0.4], [7, 0]);
  const badgeScale = useTransform(open, [0, 0.4], [0.8, 1]);
  return (
    <li>
      <button
        aria-current={active ? "page" : undefined}
        className={cn(
          ROW,
          FOCUS,
          active
            ? "bg-zinc-900/[0.07] font-medium text-zinc-950 dark:bg-white/10 dark:text-zinc-50"
            : IDLE
        )}
        onClick={onSelect}
        type="button"
        {...hintProps(item.label, rail, onHint)}
      >
        <span className="flex w-10 shrink-0 items-center justify-center">
          {item.icon ? (
            <item.icon
              aria-hidden
              className="size-[18px]"
              strokeWidth={active ? 2 : 1.75}
            />
          ) : (
            <span
              aria-hidden
              className={cn(
                "flex size-5 items-center justify-center rounded-md font-semibold text-[11px] text-white",
                item.tile
              )}
            >
              {item.label[0]}
            </span>
          )}
        </span>
        <motion.span
          className="min-w-24 flex-1 truncate pr-9"
          style={{ opacity: labels }}
        >
          {item.label}
        </motion.span>
        {item.badge ? (
          <motion.span
            className="absolute top-1/2 right-2 -mt-[9px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-orange-600 px-1 font-semibold text-[11px] text-white tabular-nums"
            style={{ x: badgeX, y: badgeY, scale: badgeScale }}
          >
            {item.badge}
            <span className="sr-only"> new</span>
          </motion.span>
        ) : null}
      </button>
    </li>
  );
}

/**
 * A sidebar you fold with a button or by dragging its edge. Labels give way
 * as it narrows, counts ride onto their icons, and it settles as a rail.
 */
export default function Sidebar({
  sections = DEFAULT_SECTIONS,
  value,
  defaultValue = "inbox",
  onValueChange,
  defaultWidth = 244,
  defaultFolded = false,
  onFoldedChange,
  user = { name: "Maya Ortega", plan: "Pro plan" },
  children,
  className,
  ref,
  ...props
}: SidebarProps) {
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const reduced = useReducedMotion();
  const width = useMotionValue(defaultFolded ? RAIL : defaultWidth);
  const [rail, setRail] = useState(defaultFolded);
  const [dragging, setDragging] = useState(false);
  const [now, setNow] = useState(defaultFolded ? RAIL : defaultWidth);
  const lastOpen = useRef(defaultWidth);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const drag = useRef<{ x: number; width: number; moved: boolean } | null>(
    null
  );
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLDivElement, []);
  const [hint, setHint] = useState<{ label: string; y: number } | null>(null);

  const open = useTransform(width, [RAIL, MIN], [0, 1]);
  const labels = useTransform(width, [112, 180], [0, 1]);
  const rules = useTransform(labels, (v) => 1 - v);

  useMotionValueEvent(width, "change", (w) => {
    setRail(w < 92);
    if (w >= 92) {
      setHint(null);
    }
  });

  // With no room for a page beside the labels, start folded.
  useLayoutEffect(() => {
    if (rootRef.current && rootRef.current.offsetWidth < 480) {
      width.jump(RAIL);
      setNow(RAIL);
      setRail(true);
    }
  }, [width]);

  const settle = (to: number) => {
    anim.current?.stop();
    setNow(to);
    setHint(null);
    if ((to === RAIL) !== (now === RAIL)) {
      onFoldedChange?.(to === RAIL);
    }
    if (to > RAIL) {
      lastOpen.current = to;
    }
    anim.current = animate(width, to, reduced ? { duration: 0 } : SETTLE);
  };
  const toggle = () => settle(now === RAIL ? lastOpen.current : RAIL);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) {
      return;
    }
    anim.current?.stop();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, width: width.get(), moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) {
      return;
    }
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 2) {
      return;
    }
    d.moved = true;
    setDragging(true);
    const raw = d.width + dx;
    if (raw > MAX) {
      const over = raw - MAX;
      width.set(MAX + over / (1.5 + over / 20));
    } else if (raw < RAIL) {
      const over = RAIL - raw;
      width.set(RAIL - over / (2.5 + over / 8));
    } else {
      width.set(raw);
    }
  };
  const onPointerEnd = () => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (d?.moved) {
      const w = width.get();
      settle(w < FOLD_AT ? RAIL : clamp(Math.round(w), MIN, MAX));
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = {
      ArrowLeft: now <= MIN ? RAIL : Math.max(now - 16, MIN),
      ArrowRight: now < MIN ? MIN : Math.min(now + 16, MAX),
      Home: RAIL,
      End: MAX,
    }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      settle(to);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle();
    }
  };

  const showHint = (el: HTMLElement | null, label: string) => {
    const root = rootRef.current;
    if (!(el && root)) {
      setHint(null);
      return;
    }
    const a = el.getBoundingClientRect();
    const b = root.getBoundingClientRect();
    setHint({ label, y: a.top - b.top + a.height / 2 });
  };

  return (
    <div
      {...props}
      className={cn(
        "relative flex h-[560px] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-950",
        dragging && "cursor-col-resize select-none",
        className
      )}
      ref={rootRef}
    >
      <motion.nav
        aria-label="Main"
        className="flex h-full shrink-0 flex-col overflow-hidden"
        style={{ width }}
      >
        <div className="flex h-14 shrink-0 items-center overflow-hidden px-2.5">
          <span className="flex w-10 shrink-0 justify-center">
            <span
              aria-hidden
              className="flex size-7 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              <svg aria-hidden="true" className="size-4" viewBox="0 0 16 16">
                <path
                  d="M3 12.5 8 3.5l5 9M5.4 9.5h5.2"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.75"
                />
              </svg>
            </span>
          </span>
          <motion.span
            className="ml-1 truncate font-semibold text-[15px] text-zinc-950 tracking-tight dark:text-zinc-50"
            style={{ opacity: labels }}
          >
            Atrium
          </motion.span>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden px-2.5 pt-1 pb-3 [scrollbar-width:none]">
          {sections.map((section, i) => (
            <div key={section.title ?? `section-${i.toString()}`}>
              {section.title ? (
                <div className="relative mb-1 h-6">
                  <motion.span
                    className="absolute inset-y-0 left-3 flex items-center whitespace-nowrap text-[12px] text-zinc-600 dark:text-zinc-400"
                    style={{ opacity: labels }}
                  >
                    {section.title}
                  </motion.span>
                  <motion.span
                    aria-hidden
                    className="absolute top-1/2 left-3 h-px w-4 bg-zinc-300 dark:bg-zinc-700"
                    style={{ opacity: rules }}
                  />
                </div>
              ) : null}
              <ul className="flex flex-col gap-0.5">
                {section.items.map((item) => (
                  <Row
                    active={item.id === current}
                    item={item}
                    key={item.id}
                    labels={labels}
                    onHint={showHint}
                    onSelect={() => {
                      setInner(item.id);
                      if (item.id !== current) {
                        onValueChange?.(item.id);
                      }
                    }}
                    open={open}
                    rail={rail}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="shrink-0 px-2.5 pb-2.5">
          {/* In the icon column, so it stays under the pointer both ways. */}
          <button
            aria-expanded={now !== RAIL}
            aria-label={now === RAIL ? "Unfold sidebar" : "Fold sidebar"}
            className={cn(ROW, FOCUS, IDLE, "mb-1")}
            onClick={toggle}
            type="button"
            {...hintProps("Unfold sidebar", rail, showHint)}
          >
            <span className="flex w-10 shrink-0 items-center justify-center">
              <FoldIcon open={open} />
            </span>
            <motion.span
              className="min-w-24 flex-1 truncate"
              style={{ opacity: labels }}
            >
              Fold
            </motion.span>
          </button>
          <button
            aria-label={`${user.name}, account settings`}
            className={cn(
              "flex h-12 w-full cursor-pointer items-center overflow-hidden rounded-xl text-left transition-colors duration-150 hover:bg-zinc-900/[0.04] dark:hover:bg-white/5",
              FOCUS,
              "focus-visible:ring-inset"
            )}
            type="button"
          >
            <span className="flex w-10 shrink-0 justify-center">
              <Face className="size-7" name={user.name} />
            </span>
            <motion.span
              className="ml-1 min-w-0 flex-1"
              style={{ opacity: labels }}
            >
              <span className="block truncate font-medium text-[13px] text-zinc-900 leading-4 dark:text-zinc-50">
                {user.name}
              </span>
              <span className="block truncate text-[12px] text-zinc-600 leading-4 dark:text-zinc-400">
                {user.plan}
              </span>
            </motion.span>
            <motion.span
              aria-hidden
              className="mr-2.5 text-zinc-400 dark:text-zinc-500"
              style={{ opacity: labels }}
            >
              <Settings className="size-4" strokeWidth={1.75} />
            </motion.span>
          </button>
        </div>
      </motion.nav>

      {/* biome-ignore lint/a11y/useSemanticElements: a window splitter is a focusable separator, not a rule */}
      <div
        aria-label="Resize sidebar"
        aria-orientation="vertical"
        aria-valuemax={MAX}
        aria-valuemin={RAIL}
        aria-valuenow={now}
        className="group relative z-10 -mx-1.5 w-3 shrink-0 cursor-col-resize touch-none outline-none after:absolute after:-inset-x-1.5 after:inset-y-0"
        onDoubleClick={toggle}
        onKeyDown={onKeyDown}
        onLostPointerCapture={onPointerEnd}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        role="separator"
        tabIndex={0}
      >
        <span
          aria-hidden
          className={cn(
            "absolute top-1/2 left-1/2 h-8 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full transition-[background-color,height] duration-200 ease-out",
            dragging
              ? "h-14 bg-zinc-900 dark:bg-zinc-100"
              : "bg-zinc-300 group-hover:h-12 group-hover:bg-zinc-400 group-focus-visible:h-12 group-focus-visible:bg-zinc-900 dark:bg-zinc-700 dark:group-focus-visible:bg-zinc-100 dark:group-hover:bg-zinc-500"
          )}
        />
      </div>

      <div className="my-2 mr-2 ml-1 min-w-0 flex-1 overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_1px_3px_rgba(0,0,0,0.05)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
        {children ?? (
          <SamplePage
            title={
              sections
                .flatMap((section) => section.items)
                .find((item) => item.id === current)?.label ?? "Inbox"
            }
          />
        )}
      </div>

      {hint && rail ? (
        <span
          aria-hidden
          className="pointer-events-none absolute left-[62px] z-30 -translate-y-1/2 whitespace-nowrap rounded-lg bg-zinc-900 px-2.5 py-1.5 font-medium text-[12px] text-white shadow-lg dark:bg-zinc-100 dark:text-zinc-900"
          style={{ top: hint.y }}
        >
          {hint.label}
        </span>
      ) : null}
    </div>
  );
}
