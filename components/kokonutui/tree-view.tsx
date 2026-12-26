"use client";

/**
 * @author: @dorianbaffier
 * @description: Tree View
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Check, ChevronRight, Minus } from "lucide-react";
import { animate } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const ROW = 40;
const INDENT = 26;
const RAIL = 9;
/** Delay between two rows when a tick runs down a branch. */
const STEP = 22;

export interface TreeNode {
  id: string;
  label: string;
  /** Gigabytes. Folders add up their children. */
  size?: number;
  children?: TreeNode[];
}

export interface TreeViewProps
  extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  title?: string;
  nodes?: TreeNode[];
  /** Ids of the leaves ticked at first. */
  defaultValue?: string[];
  defaultExpanded?: string[];
  /** Free space, in gigabytes. */
  capacity?: number;
  onValueChange?: (leaves: string[]) => void;
}

const DEMO: TreeNode[] = [
  {
    id: "photos",
    label: "Photos",
    children: [
      { id: "seoul", label: "Seoul, spring", size: 8.4 },
      { id: "bangkok", label: "Bangkok", size: 5.1 },
      {
        id: "raw",
        label: "Raw files",
        children: [
          { id: "raw-1", label: "Card 1", size: 14.2 },
          { id: "raw-2", label: "Card 2", size: 11.8 },
        ],
      },
    ],
  },
  {
    id: "video",
    label: "Video projects",
    children: [
      { id: "launch", label: "Launch film", size: 18.6 },
      { id: "b-roll", label: "B-roll", size: 9.3 },
    ],
  },
  {
    id: "docs",
    label: "Documents",
    children: [
      { id: "contracts", label: "Contracts", size: 0.4 },
      { id: "invoices", label: "Invoices", size: 0.7 },
    ],
  },
  { id: "music", label: "Music", size: 6.2 },
];

const COLORS = [
  { bg: "bg-emerald-500", stroke: "stroke-emerald-500" },
  { bg: "bg-sky-500", stroke: "stroke-sky-500" },
  { bg: "bg-orange-500", stroke: "stroke-orange-500" },
  { bg: "bg-fuchsia-500", stroke: "stroke-fuchsia-500" },
  { bg: "bg-lime-500", stroke: "stroke-lime-500" },
];
type Color = (typeof COLORS)[number];

type State = "on" | "off" | "some";
const CHECKED = { on: true, off: false, some: "mixed" } as const;

const leavesOf = (n: TreeNode): TreeNode[] =>
  n.children ? n.children.flatMap(leavesOf) : [n];
const sizeOf = (n: TreeNode) =>
  leavesOf(n).reduce((s, l) => s + (l.size ?? 0), 0);
const idsOf = (n: TreeNode): string[] => [
  n.id,
  ...(n.children?.flatMap(idsOf) ?? []),
];
const gb = (v: number) =>
  v < 1 ? `${Math.round(v * 1000)} MB` : `${v.toFixed(1)} GB`;

function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const now = useRef(value);
  useEffect(() => {
    const c = animate(now.current, value, {
      duration: 0.45,
      ease: [0.23, 1, 0.32, 1],
      onUpdate: (v) => {
        now.current = v;
        if (ref.current) {
          ref.current.textContent = v.toFixed(1);
        }
      },
    });
    return () => c.stop();
  }, [value]);
  return <span ref={ref}>{value.toFixed(1)}</span>;
}

const LINE =
  "absolute left-0 w-0.5 origin-top transition-[scale] duration-200 ease-out motion-reduce:transition-none";
const GREY = "bg-zinc-200 dark:bg-zinc-700";
/** Where the line leaves the rail for its row. */
const TURN = ROW / 2 - 7;

/** The rail down to a row, then on to the next one, coloured as far as ticks go. */
function Rail({
  depth,
  color,
  ticked,
  above,
  below,
  more,
  delay,
}: {
  depth: number;
  color: Color;
  ticked: boolean;
  /** A tick here or further down colours the part above the turn. */
  above: boolean;
  below: boolean;
  more: boolean;
  delay: number;
}) {
  return (
    <span
      aria-hidden
      className="absolute inset-y-0"
      style={{ left: (depth - 1) * INDENT + RAIL + 7 }}
    >
      <span className={cn(LINE, "top-0", GREY)} style={{ height: TURN }} />
      <span
        className={cn(LINE, "top-0", color.bg)}
        style={{
          height: TURN,
          scale: above ? "1 1" : "1 0",
          transitionDelay: `${delay}ms`,
        }}
      />
      {more ? (
        <>
          <span className={cn(LINE, "bottom-0", GREY)} style={{ top: TURN }} />
          <span
            className={cn(LINE, "bottom-0", color.bg)}
            style={{
              top: TURN,
              scale: below ? "1 1" : "1 0",
              transitionDelay: `${delay + STEP}ms`,
            }}
          />
        </>
      ) : null}
      <svg
        aria-hidden="true"
        className="absolute left-0 overflow-visible"
        fill="none"
        height="8"
        style={{ top: TURN }}
        width="16"
      >
        <path
          className="stroke-zinc-200 dark:stroke-zinc-700"
          d="M1 0 C1 5 4 7 8 7 H14"
          strokeWidth="2"
        />
        <path
          className={cn(
            "transition-[stroke-dashoffset] duration-200 ease-out motion-reduce:transition-none",
            color.stroke
          )}
          d="M1 0 C1 5 4 7 8 7 H14"
          pathLength={1}
          strokeDasharray="1 2"
          strokeDashoffset={ticked ? 0 : 1.05}
          strokeWidth="2"
          style={{ transitionDelay: `${delay + 40}ms` }}
        />
      </svg>
    </span>
  );
}

function Box({
  state,
  color,
  delay,
}: {
  state: State;
  color: Color;
  delay: number;
}) {
  const wait = { transitionDelay: `${delay}ms` };
  return (
    <span
      className={cn(
        "flex size-[18px] shrink-0 items-center justify-center rounded-[6px] text-white transition-[background-color,box-shadow] duration-150",
        state === "off"
          ? "bg-white shadow-[inset_0_0_0_1.5px_rgb(0_0_0/0.22)] dark:bg-transparent dark:shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.3)]"
          : color.bg
      )}
      style={wait}
    >
      {state === "some" ? (
        <Minus aria-hidden className="size-3" strokeWidth={3.5} />
      ) : (
        <Check
          aria-hidden
          className={cn(
            "size-3 transition-[scale,opacity] duration-150 ease-out",
            state === "off" && "scale-50 opacity-0"
          )}
          strokeWidth={3.5}
          style={wait}
        />
      )}
    </span>
  );
}

function Row({
  node: n,
  state,
  color,
  depth,
  delay,
  open,
  onToggle,
  onFold,
}: {
  node: TreeNode;
  state: State;
  color: Color;
  depth: number;
  delay: number;
  open: boolean;
  onToggle: () => void;
  onFold: () => void;
}) {
  // The box waits for the line to reach it.
  const wait = depth > 0 ? delay + 90 : delay;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the treeitem has the keys
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: the treeitem has the keys
    // biome-ignore lint/a11y/useKeyWithClickEvents: the tree handles the keys
    <div
      className="relative flex cursor-pointer select-none items-center gap-2.5 rounded-xl pr-2 transition-colors duration-100 hover:bg-zinc-100 group-focus-visible/item:ring-2 group-focus-visible/item:ring-zinc-900/40 dark:group-focus-visible/item:ring-white/50 dark:hover:bg-zinc-800"
      onClick={onToggle}
      style={{
        height: ROW,
        marginLeft: depth * INDENT,
        paddingLeft: RAIL,
      }}
    >
      <Box color={color} delay={wait} state={state} />
      <span className={cn("truncate text-sm", n.children && "font-medium")}>
        {n.label}
      </span>
      <span className="ml-auto shrink-0 text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400">
        {gb(sizeOf(n))}
      </span>
      {n.children ? (
        <button
          aria-label={open ? `Fold ${n.label}` : `Unfold ${n.label}`}
          className="relative -mr-1 flex size-7 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors duration-150 pointer-coarse:after:absolute pointer-coarse:after:-inset-2 hover:bg-zinc-200 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-white"
          onClick={(e) => {
            e.stopPropagation();
            onFold();
          }}
          tabIndex={-1}
          type="button"
        >
          <ChevronRight
            className={cn(
              "size-4 transition-transform duration-200",
              open && "rotate-90"
            )}
          />
        </button>
      ) : (
        <span className="w-6" />
      )}
    </div>
  );
}

function Group({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
        open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
      )}
      inert={!open}
    >
      {/* biome-ignore lint/a11y/useSemanticElements: the tree pattern asks for a group here */}
      <div className="-mx-1 min-h-0 overflow-hidden px-1" role="group">
        {children}
      </div>
    </div>
  );
}

export default function TreeView({
  title = "Keep on this Mac",
  nodes = DEMO,
  defaultValue = ["seoul", "contracts", "invoices", "launch"],
  defaultExpanded = ["photos", "raw", "video", "docs"],
  capacity = 64,
  onValueChange,
  className,
  ...props
}: TreeViewProps) {
  const [on, setOn] = useState(() => new Set(defaultValue));
  const [expanded, setExpanded] = useState(() => new Set(defaultExpanded));
  // When each row answers the last tick, so it runs down the branch.
  const [wave, setWave] = useState<Map<string, number>>(new Map());
  const [focus, setFocus] = useState(nodes[0]?.id);
  const tree = useRef<HTMLDivElement>(null);

  const stateOf = (n: TreeNode): State => {
    const leaves = leavesOf(n);
    const k = leaves.filter((l) => on.has(l.id)).length;
    if (k === 0) {
      return "off";
    }
    return k === leaves.length ? "on" : "some";
  };

  const toggle = (n: TreeNode) => {
    const add = stateOf(n) !== "on";
    const next = new Set(on);
    for (const leaf of leavesOf(n)) {
      if (add) {
        next.add(leaf.id);
      } else {
        next.delete(leaf.id);
      }
    }
    setWave(new Map(idsOf(n).map((id, i) => [id, i * STEP])));
    setOn(next);
    onValueChange?.([...next]);
  };

  const fold = (id: string, open?: boolean) =>
    setExpanded((s) => {
      const next = new Set(s);
      if (open ?? !next.has(id)) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });

  // Rows in the order they show, for the arrows.
  const flat = useMemo(() => {
    const out: { node: TreeNode; parent?: string }[] = [];
    const walk = (list: TreeNode[], parent?: string) => {
      for (const node of list) {
        out.push({ node, parent });
        if (node.children && expanded.has(node.id)) {
          walk(node.children, node.id);
        }
      }
    };
    walk(nodes);
    return out;
  }, [nodes, expanded]);

  const go = (id?: string) => {
    if (id) {
      setFocus(id);
      tree.current?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus();
    }
  };

  /** Right unfolds a folder, then goes in. Left folds it, then goes up. */
  const across = (row: (typeof flat)[number], inward: boolean) => {
    const open = expanded.has(row.node.id);
    if (row.node.children && open !== inward) {
      fold(row.node.id, inward);
    } else {
      go(inward ? row.node.children?.[0]?.id : row.parent);
    }
  };

  const onKey = (e: KeyboardEvent) => {
    const i = flat.findIndex((r) => r.node.id === focus);
    const row = flat[i];
    if (!row) {
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        go(flat[i + 1]?.node.id);
        break;
      case "ArrowUp":
        go(flat[i - 1]?.node.id);
        break;
      case "Home":
        go(flat[0].node.id);
        break;
      case "End":
        go(flat.at(-1)?.node.id);
        break;
      case "ArrowRight":
      case "ArrowLeft":
        across(row, e.key === "ArrowRight");
        break;
      case " ":
      case "Enter":
        toggle(row.node);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  const used = nodes.map((n) =>
    leavesOf(n).reduce((s, l) => s + (on.has(l.id) ? (l.size ?? 0) : 0), 0)
  );
  const total = used.reduce((s, v) => s + v, 0);
  const over = total > capacity;
  const scale = Math.max(capacity, total);

  const branch = (
    list: TreeNode[],
    depth: number,
    visible: boolean,
    tint?: Color
  ) => {
    const last = list.reduce((k, n, i) => (stateOf(n) === "off" ? k : i), -1);
    return list.map((n, i) => {
      const state = stateOf(n);
      const open = Boolean(n.children) && expanded.has(n.id);
      const delay = wave.get(n.id) ?? 0;
      const color = tint ?? COLORS[i % COLORS.length];
      return (
        <div
          aria-checked={CHECKED[state]}
          aria-expanded={n.children ? open : undefined}
          aria-label={`${n.label}, ${gb(sizeOf(n))}`}
          aria-level={depth + 1}
          className="group/item relative outline-none"
          data-id={n.id}
          key={n.id}
          onFocus={(e) => {
            if (e.target === e.currentTarget) {
              setFocus(n.id);
            }
          }}
          role="treeitem"
          tabIndex={visible && focus === n.id ? 0 : -1}
        >
          {depth > 0 ? (
            <Rail
              above={i <= last}
              below={i < last}
              color={color}
              delay={delay}
              depth={depth}
              more={i < list.length - 1}
              ticked={state !== "off"}
            />
          ) : null}
          <Row
            color={color}
            delay={delay}
            depth={depth}
            node={n}
            onFold={() => fold(n.id)}
            onToggle={() => {
              setFocus(n.id);
              toggle(n);
            }}
            open={open}
            state={state}
          />
          {n.children ? (
            <Group open={open}>
              {branch(n.children, depth + 1, visible && open, color)}
            </Group>
          ) : null}
        </div>
      );
    });
  };

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-sm overflow-hidden rounded-3xl bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-16px_rgb(0_0_0/0.12)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
        className
      )}
      {...props}
    >
      <div className="px-5 pt-5 pb-3">
        <h3 className="text-sm text-zinc-500 dark:text-zinc-400">{title}</h3>
        <p className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
          <span
            className={cn(
              "font-semibold text-3xl tracking-tight transition-colors duration-200",
              over && "text-red-600 dark:text-red-400"
            )}
          >
            <Count value={total} />
          </span>
          <span className="text-sm text-zinc-500 dark:text-zinc-400">
            of {capacity} GB
          </span>
          <span
            aria-live="polite"
            className={cn(
              "ml-auto text-sm",
              over
                ? "text-red-600 dark:text-red-400"
                : "text-zinc-500 dark:text-zinc-400"
            )}
          >
            {over
              ? `${gb(total - capacity)} too much`
              : `${gb(capacity - total)} left`}
          </span>
        </p>
        <div
          aria-hidden
          className="mt-3 flex h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
        >
          {nodes.map((n, i) => (
            <span
              className={cn(
                "shadow-[inset_-1.5px_0_0_white] transition-[width,background-color] duration-450 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none dark:shadow-[inset_-1.5px_0_0_var(--color-zinc-900)]",
                over ? "bg-red-500" : COLORS[i % COLORS.length].bg
              )}
              key={n.id}
              style={{ width: `${(used[i] / scale) * 100}%` }}
            />
          ))}
        </div>
      </div>
      <div
        aria-label={title}
        aria-multiselectable
        className="px-2 pb-3"
        onKeyDown={onKey}
        ref={tree}
        role="tree"
      >
        {branch(nodes, 0, true)}
      </div>
    </div>
  );
}
