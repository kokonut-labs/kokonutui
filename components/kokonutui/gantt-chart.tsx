"use client";

/**
 * @author: @dorianbaffier
 * @description: Gantt Chart
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { RotateCcw } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const COL = 19;
const ROW = 50;
const BAR = 34;
const DAY = 86_400_000;
const SPRING = { type: "spring", visualDuration: 0.3, bounce: 0.18 } as const;

/** A Notionists portrait by Zoish (CC0), drawn by DiceBear from the name. */
const face = (name: string, image?: string) =>
  image
    ? `url(${image})`
    : `url(https://api.dicebear.com/9.x/notionists/png?seed=${encodeURIComponent(name)}&size=96&backgroundColor=e5e5e5)`;

export interface GanttTask {
  id: string;
  name: string;
  owner: string;
  /** URL of the owner's photo. Without one a portrait is drawn. */
  image?: string;
  /** Days from the first day shown. */
  start: number;
  days: number;
  /** Can't start before these end. */
  after?: string[];
  /** Tailwind classes for the bar. */
  color: string;
}

export interface GanttChartProps
  extends Omit<ComponentProps<"div">, "children" | "onChange"> {
  title?: string;
  defaultTasks?: GanttTask[];
  /** The first day shown, YYYY-MM-DD. Best on a Monday. */
  from?: string;
  days?: number;
  /** Days from the first day shown. */
  today?: number;
  locale?: string;
  onTasksChange?: (tasks: GanttTask[]) => void;
}

const DEMO: GanttTask[] = [
  {
    id: "research",
    name: "Interviews",
    owner: "Ines Okafor",
    start: 0,
    days: 7,
    color:
      "bg-violet-200 text-violet-950 dark:bg-violet-800 dark:text-violet-50",
  },
  {
    id: "design",
    name: "Checkout design",
    owner: "Clara Weber",
    start: 7,
    days: 9,
    after: ["research"],
    color:
      "bg-orange-200 text-orange-950 dark:bg-orange-800 dark:text-orange-50",
  },
  {
    id: "api",
    name: "Payments API",
    owner: "Theo Laurent",
    start: 9,
    days: 11,
    after: ["research"],
    color: "bg-sky-200 text-sky-950 dark:bg-sky-800 dark:text-sky-50",
  },
  {
    id: "build",
    name: "Build",
    owner: "Sara Lindqvist",
    start: 20,
    days: 10,
    after: ["design", "api"],
    color:
      "bg-emerald-200 text-emerald-950 dark:bg-emerald-800 dark:text-emerald-50",
  },
  {
    id: "copy",
    name: "Help pages",
    owner: "Jonas Reiter",
    start: 18,
    days: 8,
    after: ["design"],
    color: "bg-rose-200 text-rose-950 dark:bg-rose-800 dark:text-rose-50",
  },
  {
    id: "launch",
    name: "Launch",
    owner: "Maya Chen",
    start: 31,
    days: 4,
    after: ["build", "copy"],
    color: "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900",
  },
];

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const endOf = (t: GanttTask) => t.start + t.days;

/** Moves whatever can't start yet. Only pushes later, never pulls back. */
function push(tasks: GanttTask[]) {
  const map = new Map(tasks.map((t) => [t.id, t]));
  const done = new Set<string>();
  const visit = (id: string): GanttTask => {
    const t = map.get(id) as GanttTask;
    if (done.has(id)) {
      return t;
    }
    done.add(id);
    const floor = Math.max(
      0,
      ...(t.after ?? []).filter((a) => map.has(a)).map((a) => endOf(visit(a)))
    );
    const next = t.start < floor ? { ...t, start: floor } : t;
    map.set(id, next);
    return next;
  };
  return tasks.map((t) => visit(t.id));
}

/** From the end of one bar, down and into the start of the next. */
function link(a: GanttTask, b: GanttTask, ra: number, rb: number) {
  const x1 = endOf(a) * COL - 9;
  const y1 = ra * ROW + (ROW + BAR) / 2 - 1;
  const x2 = b.start * COL + 1;
  const y2 = rb * ROW + ROW / 2;
  const r = Math.min(7, Math.max(1, x2 - x1));
  return `M ${x1} ${y1} L ${x1} ${y2 - r} Q ${x1} ${y2} ${x1 + r} ${y2} L ${Math.max(x2, x1 + r)} ${y2}`;
}

export default function GanttChart({
  title = "New checkout",
  defaultTasks = DEMO,
  from = "2027-01-04",
  days = 49,
  today = 11,
  locale = "en-US",
  onTasksChange,
  className,
  ...props
}: GanttChartProps) {
  const [tasks, setTasks] = useState(defaultTasks);
  const [live, setLive] = useState<{
    id: string;
    mode: "move" | "end";
    tasks: GanttTask[];
  } | null>(null);
  const [said, setSaid] = useState("");
  const drag = useRef<{ x: number; task: GanttTask } | null>(null);

  const now = live?.tasks ?? tasks;
  const rowOf = new Map(now.map((t, i) => [t.id, i]));
  const links = now
    .flatMap((to) =>
      now
        .filter((from) => to.after?.includes(from.id))
        // Back to back: any slip in the first one moves the second.
        .map((from) => ({ from, to, tight: endOf(from) === to.start }))
    )
    // Tight links are drawn last, over the grey ones.
    .sort((a, b) => Number(a.tight) - Number(b.tight));
  const first = Date.parse(`${from}T00:00:00Z`);
  const f = useMemo(() => {
    const day = new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    return (d: number) => day.format(first + d * DAY);
  }, [locale, first]);

  const finish = Math.max(...now.map(endOf));
  const planned = Math.max(...defaultTasks.map(endOf));
  const slip = finish - planned;
  // Work pushed past the last day gets the weeks it needs.
  const span = Math.max(days, Math.ceil(finish / 7) * 7);

  const change = (
    list: GanttTask[],
    task: GanttTask,
    by: number,
    mode: "move" | "end"
  ) => {
    const floor = Math.max(
      0,
      ...(task.after ?? [])
        .map((a) => endOf(list.find((t) => t.id === a) ?? task))
        .filter((e) => e <= task.start)
    );
    const next =
      mode === "move"
        ? { ...task, start: clamp(task.start + by, floor, days - task.days) }
        : { ...task, days: clamp(task.days + by, 1, days - task.start) };
    return push(list.map((t) => (t.id === task.id ? next : t)));
  };

  const down =
    (task: GanttTask, mode: "move" | "end") =>
    (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) {
        return;
      }
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, task };
      setLive({ id: task.id, mode, tasks });
    };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!(d && live)) {
      return;
    }
    // Always worked out from where it started, so bars pushed along come back
    // when you change your mind.
    const by = Math.round((e.clientX - d.x) / COL);
    const next = change(tasks, d.task, by, live.mode);
    if (
      next.some(
        (t, i) =>
          t.start !== live.tasks[i].start || t.days !== live.tasks[i].days
      )
    ) {
      setLive({ ...live, tasks: next });
    }
  };
  const save = (next: GanttTask[], id: string) => {
    const t = next.find((n) => n.id === id);
    const others = next.filter(
      (n, i) => n.id !== id && n.start !== tasks[i].start
    ).length;
    setTasks(next);
    onTasksChange?.(next);
    if (t) {
      setSaid(
        `${t.name}, ${f(t.start)} to ${f(endOf(t) - 1)}.${others ? ` ${others} more moved.` : ""}`
      );
    }
  };
  const up = () => {
    if (live) {
      save(live.tasks, live.id);
    }
    drag.current = null;
    setLive(null);
  };
  const cancel = () => {
    drag.current = null;
    setLive(null);
  };

  const onKey = (task: GanttTask) => (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.key === "Escape" && live) {
      cancel();
    } else if (by) {
      e.preventDefault();
      save(change(tasks, task, by, e.shiftKey ? "end" : "move"), task.id);
    }
  };

  const height = now.length * ROW + 10;
  return (
    <MotionConfig reducedMotion="user" transition={SPRING}>
      <div
        className={cn(
          "mx-auto w-fit max-w-full overflow-hidden rounded-3xl bg-white text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.07),0_1px_2px_rgb(0_0_0/0.05),0_12px_32px_-16px_rgb(0_0_0/0.12)] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.09)]",
          className
        )}
        {...props}
      >
        <div className="flex h-18 items-center gap-3 px-5">
          <div className="min-w-0">
            <h3 className="truncate font-semibold tracking-tight">{title}</h3>
            <p className="text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
              Done {f(finish - 1)}
              {slip ? (
                <span
                  className={cn(
                    "ml-1.5 font-medium",
                    slip > 0
                      ? "text-red-600 dark:text-red-400"
                      : "text-emerald-700 dark:text-emerald-400"
                  )}
                >
                  {Math.abs(slip)} {Math.abs(slip) === 1 ? "day" : "days"}{" "}
                  {slip > 0 ? "late" : "early"}
                </span>
              ) : (
                <span className="ml-1.5">on plan</span>
              )}
            </p>
          </div>
          <button
            className={cn(
              "ml-auto inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-zinc-100 pr-3 pl-2.5 text-[13px] outline-none transition-[opacity,background-color,visibility] duration-150 hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:bg-zinc-800 dark:focus-visible:ring-white/50 dark:hover:bg-zinc-700",
              (live || tasks === defaultTasks) && "invisible opacity-0"
            )}
            onClick={() => {
              setTasks(defaultTasks);
              onTasksChange?.(defaultTasks);
            }}
            type="button"
          >
            <RotateCcw aria-hidden className="size-3.5" />
            Reset
          </button>
        </div>
        <div className="overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:thin]">
          <div
            className="relative ml-5 pr-5"
            style={{ width: span * COL + 20 }}
          >
            <div
              aria-hidden
              className="flex h-8 text-xs text-zinc-500 tabular-nums dark:text-zinc-400"
            >
              {Array.from({ length: Math.ceil(span / 7) }, (_, w) => (
                <span
                  className="shrink-0 pt-1 pl-1.5"
                  key={f(w * 7)}
                  style={{ width: 7 * COL }}
                >
                  {f(w * 7)}
                </span>
              ))}
            </div>
            <div className="relative" style={{ height }}>
              {Array.from({ length: Math.ceil(span / 7) }, (_, w) => (
                <div aria-hidden key={f(w * 7)}>
                  <span
                    className="absolute inset-y-0 w-px bg-zinc-100 dark:bg-zinc-800"
                    style={{ left: w * 7 * COL }}
                  />
                  <span
                    className="absolute inset-y-0 bg-zinc-50 dark:bg-zinc-800/35"
                    style={{ left: (w * 7 + 5) * COL, width: 2 * COL }}
                  />
                </div>
              ))}
              <div
                aria-hidden
                className="absolute -top-1 bottom-0 w-px bg-rose-600"
                style={{ left: (today + 0.5) * COL }}
              >
                <span className="absolute -top-5 -translate-x-1/2 rounded-full bg-rose-600 px-1.5 font-medium text-[11px] text-white leading-4.5">
                  Today
                </span>
              </div>
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-visible"
                fill="none"
                height={height}
                width={span * COL}
              >
                {links.map(({ from: a, to: b, tight }) => (
                  <motion.path
                    animate={{
                      d: link(a, b, rowOf.get(a.id) ?? 0, rowOf.get(b.id) ?? 0),
                    }}
                    className={cn(
                      "transition-[stroke] duration-200",
                      tight
                        ? "stroke-zinc-900 dark:stroke-zinc-200"
                        : "stroke-zinc-300 dark:stroke-zinc-600"
                    )}
                    initial={false}
                    key={`${a.id}-${b.id}`}
                    strokeLinecap="round"
                    strokeWidth={1.75}
                  />
                ))}
              </svg>
              {now.map((t, i) => {
                const held = live?.id === t.id;
                const shoved =
                  live !== null && !held && t.start !== tasks[i].start;
                const width = t.days * COL - 3;
                const inside = width > 118;
                return (
                  <motion.div
                    animate={{ x: t.start * COL + 1.5, width }}
                    className="absolute left-0 flex items-center"
                    initial={false}
                    key={t.id}
                    style={{ top: i * ROW + (ROW - BAR) / 2, height: BAR }}
                  >
                    {/* biome-ignore lint/a11y/useSemanticElements: it holds a second handle for its length */}
                    <div
                      aria-label={`${t.name}, ${f(t.start)} to ${f(endOf(t) - 1)}, ${t.owner}. Arrows move it, Shift and arrows change its length.`}
                      className={cn(
                        "group/bar relative flex h-full w-full cursor-grab touch-pan-y select-none items-center gap-2 rounded-xl px-1.5 outline-none transition-shadow duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 dark:focus-visible:ring-white dark:focus-visible:ring-offset-zinc-900",
                        t.color,
                        held &&
                          "cursor-grabbing shadow-[0_10px_20px_-8px_rgb(0_0_0/0.4)]"
                      )}
                      onKeyDown={onKey(t)}
                      onPointerCancel={cancel}
                      onPointerDown={down(t, "move")}
                      onPointerMove={move}
                      onPointerUp={up}
                      role="button"
                      tabIndex={0}
                    >
                      <span
                        aria-hidden
                        className="size-[22px] shrink-0 rounded-[7px] bg-cover bg-zinc-200"
                        style={{ backgroundImage: face(t.owner, t.image) }}
                      />
                      {inside ? (
                        <span className="truncate font-medium text-[13px]">
                          {t.name}
                        </span>
                      ) : null}
                      <span
                        aria-hidden
                        className="absolute inset-y-0 -right-1 w-4 cursor-ew-resize touch-none after:absolute after:inset-y-2.5 after:right-2.5 after:w-[3px] after:rounded-full after:bg-current after:opacity-0 after:transition-opacity after:duration-150 group-hover/bar:after:opacity-40 group-focus-visible/bar:after:opacity-40"
                        onPointerDown={down(t, "end")}
                      />
                    </div>
                    {inside ? null : (
                      <span className="absolute left-full ml-2 whitespace-nowrap font-medium text-[13px]">
                        {t.name}
                      </span>
                    )}
                    {held || shoved ? (
                      <span
                        aria-hidden
                        className={cn(
                          "pointer-events-none absolute left-full z-10 ml-2 whitespace-nowrap rounded-full px-2 font-medium text-xs tabular-nums leading-5.5",
                          held
                            ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                            : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
                          !inside && "ml-18"
                        )}
                      >
                        {held
                          ? `${f(t.start)} – ${f(endOf(t) - 1)}`
                          : `+${t.start - tasks[i].start} d`}
                      </span>
                    ) : null}
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
        <p aria-live="polite" className="sr-only">
          {said}
        </p>
      </div>
    </MotionConfig>
  );
}
