"use client";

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

export interface TreeItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  items?: TreeItem[];
}

export interface SidebarTreeProps
  extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  items?: TreeItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Ids of the groups open at the start. The current page's always are. */
  defaultOpen?: string[];
}

const DEFAULT_ITEMS: TreeItem[] = [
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

/** Whether `id` is this item or somewhere inside it. */
function holds(item: TreeItem, id: string): boolean {
  return item.id === id || (item.items?.some((i) => holds(i, id)) ?? false);
}

const parents = (items: TreeItem[], id: string): string[] =>
  items.flatMap((item) =>
    item.items && item.id !== id && holds(item, id)
      ? [item.id, ...parents(item.items, id)]
      : []
  );

interface BranchProps {
  items: TreeItem[];
  depth: number;
  current: string;
  open: Set<string>;
  reduced: boolean;
  onToggle: (id: string) => void;
  onSelect: (id: string) => void;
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
    if (to === null) {
      const back = reduced
        ? { duration: 0 }
        : ({ duration: 0.18, ease: "easeOut" } as const);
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
    const a = animate(y, to, reduced ? { duration: 0 } : DRAW);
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
            inside={inside}
            isOpen={isOpen}
            item={item}
            key={item.id}
            onClick={() => (item.items ? onToggle(item.id) : onSelect(item.id))}
            reduced={reduced}
          >
            {item.items ? (
              <Branch
                current={current}
                depth={depth + 1}
                items={item.items}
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

function Entry({
  item,
  depth,
  active,
  inside,
  isOpen,
  reduced,
  onClick,
  children,
}: {
  item: TreeItem;
  depth: number;
  active: boolean;
  inside: boolean;
  isOpen: boolean;
  reduced: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <li>
      <button
        aria-controls={item.items ? id : undefined}
        aria-current={active ? "page" : undefined}
        aria-expanded={item.items ? isOpen : undefined}
        className={cn(
          "group relative flex w-full cursor-pointer items-center gap-2.5 rounded-xl pr-2 text-left text-[14px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-inset dark:focus-visible:ring-zinc-500",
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
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {item.items ? (
          <span className="relative flex size-5 shrink-0 items-center justify-center">
            {/* Closed over the current page: a dot says it's in here. */}
            <span
              className={cn(
                "absolute size-1.5 rounded-full bg-blue-600 transition-opacity duration-150 group-hover:opacity-0 dark:bg-blue-500",
                inside && !isOpen ? "opacity-100" : "opacity-0"
              )}
            />
            <ChevronRight
              aria-hidden
              className={cn(
                "size-3.5 text-zinc-400 transition-[rotate,opacity,color] duration-200 ease-out group-hover:text-zinc-600 dark:text-zinc-500 dark:group-hover:text-zinc-300",
                isOpen && "rotate-90",
                inside && !isOpen && "opacity-0 group-hover:opacity-100"
              )}
              strokeWidth={2.25}
            />
          </span>
        ) : null}
      </button>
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
 * tree and bends into the page you are on; pick another and it redraws.
 */
export default function SidebarTree({
  items = DEFAULT_ITEMS,
  value,
  defaultValue = "trials",
  onValueChange,
  defaultOpen = ["start"],
  className,
  ...props
}: SidebarTreeProps) {
  const [inner, setInner] = useState(defaultValue);
  const current = value ?? inner;
  const reduced = useReducedMotion() ?? false;
  const [open, setOpen] = useState(
    () => new Set([...defaultOpen, ...parents(items, current)])
  );

  return (
    <nav
      aria-label="Documentation"
      {...props}
      className={cn("w-full max-w-64 select-none", className)}
    >
      <Branch
        current={current}
        depth={0}
        items={items}
        onSelect={(id) => {
          setInner(id);
          if (id !== current) {
            onValueChange?.(id);
          }
        }}
        onToggle={(id) =>
          setOpen((was) => {
            const next = new Set(was);
            if (!next.delete(id)) {
              next.add(id);
            }
            return next;
          })
        }
        open={open}
        reduced={reduced}
      />
    </nav>
  );
}
