"use client";

/**
 * @author: @dorianbaffier
 * @description: Nested Sidebar
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import {
  BookOpen,
  Boxes,
  ChevronRight,
  LifeBuoy,
  type LucideIcon,
  Rocket,
  Webhook,
} from "lucide-react";
import {
  AnimatePresence,
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type ComponentProps,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface NestedSidebarItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  items?: NestedSidebarItem[];
}

export interface NestedSidebarProps
  extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  items?: NestedSidebarItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Ids of the groups open at the start. The current page's always are. */
  defaultOpen?: string[];
  /** Start as a rail of icons. */
  defaultFolded?: boolean;
  onFoldedChange?: (folded: boolean) => void;
}

const DEFAULT_ITEMS: NestedSidebarItem[] = [
  {
    id: "start",
    label: "Get started",
    icon: Rocket,
    items: [
      { id: "quickstart", label: "Quickstart" },
      { id: "install", label: "Installation" },
      { id: "keys", label: "API keys" },
    ],
  },
  {
    id: "guides",
    label: "Guides",
    icon: BookOpen,
    items: [
      { id: "payments", label: "Accept a payment" },
      {
        id: "subscriptions",
        label: "Subscriptions",
        items: [
          { id: "plans", label: "Plans and prices" },
          { id: "trials", label: "Free trials" },
          { id: "proration", label: "Proration" },
        ],
      },
      { id: "refunds", label: "Refunds" },
      { id: "invoices", label: "Invoices" },
    ],
  },
  {
    id: "sdks",
    label: "SDKs",
    icon: Boxes,
    items: [
      { id: "node", label: "Node.js" },
      { id: "python", label: "Python" },
      { id: "react", label: "React" },
    ],
  },
  {
    id: "webhooks",
    label: "Webhooks",
    icon: Webhook,
    items: [
      { id: "events", label: "Event types" },
      { id: "signatures", label: "Verify signatures" },
    ],
  },
  { id: "support", label: "Support", icon: LifeBuoy },
];

const ROW = 34;
const DRAW = { type: "spring", stiffness: 380, damping: 38 } as const;
const HEIGHT = { type: "spring", stiffness: 420, damping: 42 } as const;
const BEND = 9;
/** Width of the rail: an icon and its padding on both sides. */
const RAIL = 54;
const WIDTH = 256;
const FOLD = { type: "spring", stiffness: 420, damping: 40 } as const;
const NONE = new Set<string>();

/** Whether `id` is this item or somewhere inside it. */
function holds(item: NestedSidebarItem, id: string): boolean {
  return item.id === id || (item.items?.some((i) => holds(i, id)) ?? false);
}

const parents = (items: NestedSidebarItem[], id: string): string[] =>
  items.flatMap((item) =>
    item.items && item.id !== id && holds(item, id)
      ? [item.id, ...parents(item.items, id)]
      : []
  );

interface BranchProps {
  items: NestedSidebarItem[];
  depth: number;
  current: string;
  open: Set<string>;
  folded: boolean;
  /** Opacity of the labels while the sidebar folds. */
  labels: MotionValue<number>;
  reduced: boolean;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
}

/** A window whose divider follows the sidebar's edge. */
function FoldIcon({ open }: { open: MotionValue<number> }) {
  const x = useTransform(open, [0, 1], [7, 10.5]);
  return (
    <svg
      aria-hidden="true"
      className="size-[18px] shrink-0"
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

/** Names a row beside the rail. Put it right after the row's button. */
function Hint({ children }: { children: string }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-full z-30 ml-2 -translate-y-1/2 whitespace-nowrap rounded-lg bg-zinc-900 px-2.5 py-1.5 font-medium text-[12px] text-white opacity-0 shadow-lg peer-hover:opacity-100 peer-focus-visible:opacity-100 dark:bg-zinc-100 dark:text-zinc-900"
    >
      {children}
    </span>
  );
}

/** The line from a group's icon down to the row that leads to the page. */
function Path({
  to,
  reduced,
}: {
  /** Middle of that row in px, or null when the page is elsewhere. */
  to: number | null;
  reduced: boolean;
}) {
  const y = useMotionValue(to ?? 0);
  const shown = useMotionValue(to === null ? 0 : 1);
  const d = useTransform(
    y,
    (v) => `M1 -4V${Math.max(v - BEND, -4)}Q1 ${v} ${1 + BEND} ${v}H14`
  );
  const seen = useRef(to !== null);

  useEffect(() => {
    if (reduced) {
      seen.current = to !== null;
      y.jump(to ?? 0);
      shown.jump(to === null ? 0 : 1);
      return;
    }
    if (to === null) {
      const back = { duration: 0.18, ease: "easeOut" } as const;
      const a = animate(y, 0, back);
      const b = animate(shown, 0, back);
      seen.current = false;
      return () => {
        a.stop();
        b.stop();
      };
    }
    if (!seen.current) {
      seen.current = true;
      shown.set(1);
    }
    const a = animate(y, to, DRAW);
    return () => a.stop();
  }, [to, reduced, y, shown]);

  return (
    <motion.path
      className="stroke-blue-600 dark:stroke-blue-500"
      d={d}
      fill="none"
      strokeLinecap="round"
      strokeWidth="2"
      style={{ opacity: shown }}
    />
  );
}

function Branch({
  items,
  depth,
  current,
  open,
  folded,
  labels,
  reduced,
  onToggle,
  onSelect,
}: BranchProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const count = items.length;
  const lead = items.findIndex((item) => holds(item, current));
  const [middle, setMiddle] = useState<number | null>(null);
  const [end, setEnd] = useState(0);

  // Rows move while groups above them open, so keep reading where they are.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || depth === 0) {
      return;
    }
    const measure = () => {
      const row = list.children[lead] as HTMLElement | undefined;
      const lastRow = list.children[count - 1] as HTMLElement | undefined;
      setMiddle(row ? row.offsetTop + ROW / 2 : null);
      setEnd(lastRow ? lastRow.offsetTop + ROW / 2 : 0);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [lead, depth, count]);

  const rail = depth === 1 ? 19 : 21;

  return (
    <ul className="relative flex flex-col" ref={listRef}>
      {items.map((item) => {
        const isOpen = open.has(item.id);
        const inside = item.items ? holds(item, current) : false;
        const active = item.id === current;
        return (
          <Entry
            active={active}
            depth={depth}
            folded={folded}
            inside={inside}
            isOpen={isOpen}
            item={item}
            key={item.id}
            labels={labels}
            onClick={() => (item.items ? onToggle(item.id) : onSelect(item.id))}
            reduced={reduced}
          >
            {item.items ? (
              <Branch
                current={current}
                depth={depth + 1}
                folded={folded}
                items={item.items}
                labels={labels}
                onSelect={onSelect}
                onToggle={onToggle}
                open={open}
                reduced={reduced}
              />
            ) : null}
          </Entry>
        );
      })}
      {depth > 0 ? (
        <li
          aria-hidden
          className="pointer-events-none absolute top-0"
          style={{ left: (depth - 1) * 20 + rail - 1 }}
        >
          <svg
            aria-hidden="true"
            className="overflow-visible"
            height="1"
            width="16"
          >
            <path
              className="stroke-zinc-200 dark:stroke-zinc-800"
              d={`M1 -4V${Math.max(end + 8, 0)}`}
              fill="none"
              strokeLinecap="round"
              strokeWidth="1.5"
            />
            <Path reduced={reduced} to={middle} />
          </svg>
        </li>
      ) : null}
    </ul>
  );
}

/** The chevron of a group, or a dot when it is closed over the page. */
function Disclosure({
  inside,
  isOpen,
  labels,
}: {
  inside: boolean;
  isOpen: boolean;
  labels: MotionValue<number>;
}) {
  const dot = inside && !isOpen;
  return (
    <motion.span
      className="relative flex size-5 shrink-0 items-center justify-center"
      style={{ opacity: labels }}
    >
      <span
        className={cn(
          "absolute size-1.5 rounded-full bg-blue-600 transition-opacity duration-150 group-hover:opacity-0 dark:bg-blue-500",
          dot ? "opacity-100" : "opacity-0"
        )}
      />
      <ChevronRight
        aria-hidden
        className={cn(
          "size-3.5 text-zinc-400 transition-[rotate,opacity,color] duration-200 ease-out group-hover:text-zinc-600 dark:text-zinc-500 dark:group-hover:text-zinc-300",
          isOpen && "rotate-90",
          dot && "opacity-0 group-hover:opacity-100"
        )}
        strokeWidth={2.25}
      />
    </motion.span>
  );
}

function Entry({
  item,
  depth,
  active,
  inside,
  isOpen,
  folded,
  labels,
  reduced,
  onClick,
  children,
}: {
  item: NestedSidebarItem;
  depth: number;
  active: boolean;
  inside: boolean;
  isOpen: boolean;
  folded: boolean;
  labels: MotionValue<number>;
  reduced: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <li className="relative">
      <button
        aria-controls={item.items ? id : undefined}
        aria-current={active ? "page" : undefined}
        aria-expanded={item.items ? isOpen : undefined}
        className={cn(
          "group peer relative flex w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-xl pr-2 text-left text-[14px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-inset dark:focus-visible:ring-zinc-500",
          active || inside
            ? "font-medium text-zinc-950 dark:text-zinc-50"
            : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50",
          depth === 0 && "text-zinc-900 dark:text-zinc-100"
        )}
        onClick={onClick}
        style={{
          height: ROW,
          paddingLeft: depth === 0 ? 10 : (depth - 1) * 20 + 38,
        }}
        type="button"
      >
        {item.icon ? (
          <item.icon
            aria-hidden
            className={cn(
              "size-[18px] shrink-0 transition-colors duration-150",
              inside || active
                ? "text-blue-600 dark:text-blue-500"
                : "text-zinc-500 group-hover:text-zinc-900 dark:text-zinc-400 dark:group-hover:text-zinc-50"
            )}
            strokeWidth={1.75}
          />
        ) : null}
        <motion.span
          className="min-w-0 flex-1 truncate"
          style={{ opacity: labels }}
        >
          {item.label}
        </motion.span>
        {item.items ? (
          <Disclosure inside={inside} isOpen={isOpen} labels={labels} />
        ) : null}
      </button>
      {folded ? <Hint>{item.label}</Hint> : null}
      {item.items ? (
        <AnimatePresence initial={false}>
          {isOpen ? (
            <motion.div
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden"
              exit={{ height: 0, opacity: 0 }}
              id={id}
              initial={{ height: 0, opacity: 0 }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { height: HEIGHT, opacity: { duration: 0.15 } }
              }
            >
              <div className={cn("pt-0.5", depth === 0 && "pb-2")}>
                {children}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      ) : null}
    </li>
  );
}

/**
 * A sidebar for nested pages. One line runs from the section's icon down the
 * tree and bends into the page you are on; pick another and it redraws. The
 * button at the foot folds it to a rail of icons.
 */
export default function NestedSidebar({
  items = DEFAULT_ITEMS,
  value,
  defaultValue = "trials",
  onValueChange,
  defaultOpen = ["start"],
  defaultFolded = false,
  onFoldedChange,
  className,
  ...props
}: NestedSidebarProps) {
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const reduced = useReducedMotion() ?? false;
  const [open, setOpen] = useState(
    () => new Set([...defaultOpen, ...parents(items, current)])
  );
  const [folded, setFolded] = useState(defaultFolded);
  // 0 is the rail, 1 the full sidebar.
  const t = useMotionValue(defaultFolded ? 0 : 1);
  const width = useTransform(t, (v) => RAIL + (WIDTH - RAIL) * v);
  const labels = useTransform(t, [0.35, 0.9], [0, 1]);

  useEffect(() => {
    const controls = animate(
      t,
      folded ? 0 : 1,
      reduced ? { duration: 0 } : FOLD
    );
    return () => controls.stop();
  }, [folded, reduced, t]);

  const fold = (to: boolean) => {
    setFolded(to);
    onFoldedChange?.(to);
  };

  const toggle = (id: string) => {
    // In the rail a section's icon opens the sidebar on that section.
    if (folded) {
      fold(false);
      setOpen((was) => new Set(was).add(id));
      return;
    }
    setOpen((was) => {
      const next = new Set(was);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <motion.nav
      aria-label="Documentation"
      {...(props as ComponentProps<typeof motion.nav>)}
      className={cn(
        "flex h-[600px] max-w-full shrink-0 select-none flex-col",
        className
      )}
      style={{ ...props.style, width }}
    >
      <div
        className={cn(
          "min-h-0 flex-1 px-2 pt-2 [scrollbar-width:none]",
          // Scrolling would clip the names beside the rail.
          !folded && "overflow-y-auto overflow-x-hidden"
        )}
      >
        <Branch
          current={current}
          depth={0}
          folded={folded}
          items={items}
          labels={labels}
          onSelect={(id) => {
            setInner(id);
            if (id !== current) {
              onValueChange?.(id);
            }
          }}
          onToggle={toggle}
          open={folded ? NONE : open}
          reduced={reduced}
        />
      </div>
      <div className="relative shrink-0 p-2">
        <button
          aria-expanded={!folded}
          aria-label={folded ? "Unfold sidebar" : "Fold sidebar"}
          className="peer flex h-[34px] w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-xl pl-2.5 text-left text-[14px] text-zinc-600 outline-none transition-colors duration-150 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-inset dark:text-zinc-400 dark:focus-visible:ring-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
          onClick={() => fold(!folded)}
          type="button"
        >
          <FoldIcon open={t} />
          <motion.span style={{ opacity: labels }}>Fold</motion.span>
        </button>
        {folded ? <Hint>Unfold sidebar</Hint> : null}
      </div>
    </motion.nav>
  );
}
