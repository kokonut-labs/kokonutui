"use client";

/**
 * @author: @dorianbaffier
 * @description: Breadcrumb Switcher
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Select } from "@base-ui/react/select";
import { Check, ChevronsUpDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface PathNode {
  id: string;
  label: string;
  /** A small mark before the label. */
  mark?: ReactNode;
  /** Grey text on the right of the row in the menu. */
  note?: string;
  children?: PathNode[];
}

export interface BreadcrumbSwitcherProps
  extends Omit<ComponentProps<"nav">, "children" | "defaultValue"> {
  /** The first level; every node carries the levels under it. */
  nodes?: PathNode[];
  /** Ids from the root to the current page. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (path: string[]) => void;
}

function Tile({ letter, className }: { letter: string; className: string }) {
  return (
    <span
      className={cn(
        "flex size-[18px] items-center justify-center rounded-md font-semibold text-[10px] text-white",
        className
      )}
    >
      {letter}
    </span>
  );
}

function Dot({ className }: { className: string }) {
  return (
    <span className="flex h-[18px] w-2 items-center">
      <span className={cn("size-2 rounded-full", className)} />
    </span>
  );
}

const ENVIRONMENTS: PathNode[] = [
  {
    id: "production",
    label: "Production",
    mark: <Dot className="bg-emerald-500" />,
  },
  { id: "staging", label: "Staging", mark: <Dot className="bg-sky-500" /> },
  {
    id: "preview",
    label: "Preview",
    mark: <Dot className="bg-zinc-400" />,
  },
];

const DEFAULT_NODES: PathNode[] = [
  {
    id: "northwind",
    label: "Northwind",
    note: "Team",
    mark: <Tile className="bg-emerald-600" letter="N" />,
    children: [
      { id: "storefront", label: "Storefront", children: ENVIRONMENTS },
      { id: "admin", label: "Admin", children: ENVIRONMENTS },
      { id: "checkout-api", label: "Checkout API", children: ENVIRONMENTS },
      { id: "docs", label: "Docs", children: ENVIRONMENTS.slice(0, 1) },
    ],
  },
  {
    id: "halfmoon",
    label: "Halfmoon Studio",
    note: "Team",
    mark: <Tile className="bg-orange-600" letter="H" />,
    children: [
      { id: "portfolio", label: "Portfolio", children: ENVIRONMENTS },
      { id: "booking", label: "Booking", children: ENVIRONMENTS },
    ],
  },
  {
    id: "maya",
    label: "Maya Ortega",
    note: "Personal",
    mark: <Tile className="bg-zinc-600" letter="M" />,
    children: [{ id: "blog", label: "Blog", children: ENVIRONMENTS }],
  },
];

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const WIDTH = { type: "spring", stiffness: 900, damping: 60 } as const;

/** A label that rolls to its new text, in the direction it sat in the menu. */
function Roll({
  node,
  direction,
  reduced,
}: {
  node: PathNode;
  direction: number;
  reduced: boolean;
}) {
  const innerRef = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | "auto">("auto");

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) {
      return;
    }
    const measure = () => setWidth(el.offsetWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.span
      animate={{ width }}
      className="relative block h-8 min-w-0 max-w-full overflow-hidden"
      initial={false}
      transition={reduced ? { duration: 0 } : WIDTH}
    >
      <span className="absolute left-0 flex h-8 w-max" ref={innerRef}>
        <AnimatePresence custom={direction} initial={false} mode="popLayout">
          <motion.span
            animate="here"
            className="flex h-8 items-center gap-2 whitespace-nowrap"
            custom={direction}
            exit="gone"
            initial="away"
            key={node.id}
            transition={{ duration: reduced ? 0 : 0.26, ease: EASE_OUT }}
            variants={{
              away: (d: number) => ({ y: d * 22, opacity: 0 }),
              here: { y: 0, opacity: 1 },
              gone: (d: number) => ({ y: d * -22, opacity: 0 }),
            }}
          >
            {node.mark}
            {node.label}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.span>
  );
}

function Level({
  options,
  node,
  current,
  reduced,
  onPick,
}: {
  options: PathNode[];
  node: PathNode;
  /** The last crumb, the page you are on. */
  current: boolean;
  reduced: boolean;
  onPick: (id: string) => void;
}) {
  const [direction, setDirection] = useState(1);
  const place = (id: string) => options.findIndex((o) => o.id === id);

  return (
    <Select.Root
      items={options.map((o) => ({ value: o.id, label: o.label }))}
      modal={false}
      onValueChange={(id) => {
        if (id && id !== node.id) {
          setDirection(place(id) > place(node.id) ? 1 : -1);
          onPick(id);
        }
      }}
      value={node.id}
    >
      <Select.Trigger
        aria-label={`${node.label}, switch`}
        className={cn(
          "group flex h-8 min-w-0 cursor-pointer select-none items-center gap-1.5 rounded-[10px] pr-1.5 pl-2.5 text-[14px] outline-none transition-colors duration-150",
          "hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400 data-popup-open:bg-transparent dark:focus-visible:ring-zinc-500 dark:hover:bg-zinc-800",
          current
            ? "font-medium text-zinc-900 dark:text-zinc-50"
            : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
        )}
      >
        <Select.Value className="min-w-0">
          {() => <Roll direction={direction} node={node} reduced={reduced} />}
        </Select.Value>
        <ChevronsUpDown
          aria-hidden
          className="size-3 shrink-0 text-zinc-400 transition-colors duration-150 group-hover:text-zinc-600 dark:text-zinc-500 dark:group-hover:text-zinc-300"
          strokeWidth={2}
        />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner className="z-50 outline-none" sideOffset={6}>
          <Select.Popup
            className={cn(
              "min-w-[calc(var(--anchor-width)+44px)] rounded-2xl bg-white p-1 text-[14px] outline-none",
              "shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_2px_4px_rgba(0,0,0,0.04),0_16px_40px_-12px_rgba(0,0,0,0.22)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_16px_40px_-12px_rgba(0,0,0,0.8)]",
              "transition-opacity duration-100 data-ending-style:opacity-0 data-starting-style:opacity-0 data-starting-style:duration-0"
            )}
          >
            <Select.List className="max-h-72 overflow-y-auto">
              {options.map((option) => (
                <Select.Item
                  className="flex h-8 cursor-pointer select-none items-center gap-2 rounded-xl pr-2 pl-1.5 text-zinc-600 outline-none data-highlighted:bg-zinc-100 data-highlighted:text-zinc-950 data-selected:text-zinc-950 dark:text-zinc-400 dark:data-highlighted:bg-zinc-800 dark:data-highlighted:text-zinc-50 dark:data-selected:text-zinc-50"
                  key={option.id}
                  value={option.id}
                >
                  <Select.ItemText className="flex flex-1 items-center gap-2 whitespace-nowrap">
                    {option.mark}
                    {option.label}
                  </Select.ItemText>
                  {option.note ? (
                    <span className="pl-4 font-normal text-[12px] text-zinc-500 dark:text-zinc-400">
                      {option.note}
                    </span>
                  ) : null}
                  <span className="flex w-4 justify-end">
                    <Select.ItemIndicator>
                      <Check
                        aria-hidden
                        className="size-3.5"
                        strokeWidth={2.25}
                      />
                    </Select.ItemIndicator>
                  </span>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

/** Walks the ids down the tree; missing ones fall to the first child. */
function resolve(nodes: PathNode[], path: string[]) {
  const levels: { options: PathNode[]; node: PathNode }[] = [];
  let options: PathNode[] | undefined = nodes;
  for (let i = 0; options?.length; i++) {
    const node: PathNode = options.find((o) => o.id === path[i]) ?? options[0];
    levels.push({ options, node });
    options = node.children;
  }
  return levels;
}

/**
 * A breadcrumb where every level is also a switcher. The menu opens right on
 * top of the crumb, so the current name doesn't move, and the pick rolls in.
 */
export default function BreadcrumbSwitcher({
  nodes = DEFAULT_NODES,
  value,
  defaultValue = ["northwind", "storefront", "production"],
  onValueChange,
  className,
  ...props
}: BreadcrumbSwitcherProps) {
  const [inner, setInner] = useState(defaultValue);
  const levels = resolve(nodes, value ?? inner);
  const reduced = useReducedMotion() ?? false;

  return (
    <nav
      aria-label="Breadcrumb"
      {...props}
      className={cn("min-w-0", className)}
    >
      <ol className="flex flex-wrap items-center gap-y-1">
        {levels.map(({ options, node }, depth) => (
          <li
            className="flex min-w-0 items-center"
            key={`level-${depth.toString()}`}
          >
            <Level
              current={depth === levels.length - 1}
              node={node}
              onPick={(id) => {
                // Levels below keep their place when the new parent has them too.
                const next = levels.map((l) => l.node.id);
                next[depth] = id;
                const path = resolve(nodes, next).map((l) => l.node.id);
                setInner(path);
                onValueChange?.(path);
              }}
              options={options}
              reduced={reduced}
            />
            {depth < levels.length - 1 ? (
              <svg
                aria-hidden="true"
                className="mx-0.5 h-5 w-2 text-zinc-300 dark:text-zinc-700"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.5"
                viewBox="0 0 8 20"
              >
                <path d="M6 3 2 17" />
              </svg>
            ) : null}
          </li>
        ))}
      </ol>
    </nav>
  );
}
