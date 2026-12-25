"use client";

/**
 * @author: @dorianbaffier
 * @description: Dropdown Menu
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Menu } from "@base-ui/react/menu";
import { Columns3, Rows3, SlidersHorizontal } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ComponentProps, useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface ViewOptions {
  layout: "list" | "board";
  sort: "Manual" | "Priority" | "Due date";
  assignee: boolean;
  due: boolean;
  label: boolean;
  completed: boolean;
}

const DEFAULTS: ViewOptions = {
  layout: "list",
  sort: "Manual",
  assignee: true,
  due: true,
  label: false,
  completed: true,
};
const SORTS: ViewOptions["sort"][] = ["Manual", "Priority", "Due date"];
const TOGGLES = [
  ["assignee", "Assignee"],
  ["due", "Due date"],
  ["label", "Label"],
  ["completed", "Completed"],
] as const;

const SPRING = { type: "spring", duration: 0.45, bounce: 0.1 } as const;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

const TASKS = [
  { id: 1, title: 46, column: 0, priority: 3, due: 2, tone: "bg-orange-500" },
  { id: 2, title: 64, column: 1, priority: 1, due: 4, tone: "bg-sky-500" },
  { id: 3, title: 38, column: 0, priority: 4, due: 1, tone: "bg-rose-500" },
  { id: 4, title: 56, column: 2, priority: 5, due: 5, tone: "bg-zinc-400" },
  { id: 5, title: 50, column: 1, priority: 2, due: 3, tone: "bg-emerald-500" },
];
const STAGE_W = 240;
const DONE = 2;

function place(view: ViewOptions) {
  const shown = TASKS.filter((task) => view.completed || task.column !== DONE);
  if (view.sort === "Priority") {
    shown.sort((a, b) => a.priority - b.priority);
  } else if (view.sort === "Due date") {
    shown.sort((a, b) => a.due - b.due);
  }
  const columns = view.completed ? 3 : 2;
  const gap = 6;
  const width = (STAGE_W - gap * (columns - 1)) / columns;
  const filled = [0, 0, 0];
  return shown.map((task, row) => {
    if (view.layout === "list") {
      return { task, x: 0, y: row * 22, width: STAGE_W, height: 18 };
    }
    const spot = {
      task,
      x: task.column * (width + gap),
      y: filled[task.column] * 48,
      width,
      height: 42,
    };
    filled[task.column] += 1;
    return spot;
  });
}

function Pop({ show, className }: { show: boolean; className: string }) {
  return (
    <motion.span
      animate={{ opacity: show ? 1 : 0, scale: show ? 1 : 0.4 }}
      className={className}
      initial={false}
      transition={{ duration: 0.2, ease: EASE_OUT }}
    />
  );
}

/** The list or board, drawn small, following every choice in the menu. */
function Miniature({ view }: { view: ViewOptions }) {
  const board = view.layout === "board";
  return (
    <div
      aria-hidden="true"
      className="h-[130px] overflow-hidden rounded-xl bg-zinc-100 p-3 dark:bg-zinc-800"
    >
      <div className="relative h-full">
        <AnimatePresence initial={false}>
          {place(view).map(({ task, ...box }) => (
            <motion.div
              animate={{ ...box, opacity: 1 }}
              className="absolute top-0 left-0 rounded-md bg-white shadow-[0_1px_2px_rgb(0_0_0/0.08)] dark:bg-zinc-700"
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              initial={{ ...box, opacity: 0 }}
              key={task.id}
              transition={{ ...SPRING, opacity: { duration: 0.2 } }}
            >
              <span
                className={cn(
                  "absolute top-[6px] left-1.5 size-1.5 rounded-full",
                  task.column === DONE
                    ? "bg-zinc-300 dark:bg-zinc-500"
                    : "shadow-[inset_0_0_0_1.5px_#a1a1aa]"
                )}
              />
              <motion.span
                animate={{ width: board ? task.title * 0.7 : task.title * 1.3 }}
                className={cn(
                  "absolute top-[7px] left-[18px] h-1 rounded-full",
                  task.column === DONE
                    ? "bg-zinc-300 dark:bg-zinc-500"
                    : "bg-zinc-700 dark:bg-zinc-200"
                )}
                initial={false}
                transition={SPRING}
              />
              <span
                className={cn(
                  "absolute right-1.5 flex items-center gap-1.5",
                  board ? "bottom-1.5 left-1.5" : "top-[4px]"
                )}
              >
                <Pop
                  className={cn("h-1.5 w-3.5 rounded-full", task.tone)}
                  show={view.label}
                />
                <Pop
                  className="h-1 w-4 rounded-full bg-zinc-300 dark:bg-zinc-500"
                  show={view.due}
                />
                <Pop
                  className={cn(
                    "size-2.5 rounded-full bg-zinc-400",
                    board && "ml-auto"
                  )}
                  show={view.assignee}
                />
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export interface DropdownMenuProps
  extends Omit<
    ComponentProps<typeof Menu.Trigger>,
    "children" | "defaultValue" | "value"
  > {
  label?: string;
  value?: ViewOptions;
  defaultValue?: ViewOptions;
  onValueChange?: (value: ViewOptions) => void;
}

const ITEM =
  "flex h-9 cursor-default select-none items-center justify-between rounded-[10px] px-2.5 text-sm outline-none data-highlighted:bg-zinc-100 dark:data-highlighted:bg-zinc-800";

export default function DropdownMenu({
  label = "View",
  value,
  defaultValue = DEFAULTS,
  onValueChange,
  className,
  ...props
}: DropdownMenuProps) {
  const id = useId();
  const [local, setLocal] = useState(defaultValue);
  const view = value ?? local;
  const set = (patch: Partial<ViewOptions>) => {
    const next = { ...view, ...patch };
    setLocal(next);
    onValueChange?.(next);
  };
  const changed = Object.keys(DEFAULTS).some(
    (key) =>
      view[key as keyof ViewOptions] !== defaultValue[key as keyof ViewOptions]
  );

  return (
    <MotionConfig reducedMotion="user">
      <Menu.Root>
        <Menu.Trigger
          className={cn(
            "relative flex h-9 items-center gap-2 rounded-xl bg-white pr-3.5 pl-3 font-medium text-sm text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.1),0_1px_2px_rgb(0_0_0/0.05)] transition-colors duration-150 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-400 data-popup-open:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)] dark:data-popup-open:bg-zinc-800 dark:hover:bg-zinc-800",
            className
          )}
          {...props}
        >
          <SlidersHorizontal
            aria-hidden="true"
            className="size-4 text-zinc-500 dark:text-zinc-400"
          />
          {label}
          {changed && (
            <span className="absolute top-2 left-6 size-1.5 rounded-full bg-orange-500 shadow-[0_0_0_2px_white] dark:shadow-[0_0_0_2px_#18181b]">
              <span className="sr-only">, changed</span>
            </span>
          )}
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner className="z-50" sideOffset={8}>
            <Menu.Popup className="max-h-(--available-height) w-[276px] origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-2xl bg-white p-1.5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_40px_-12px_rgb(0_0_0/0.25)] outline-none transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.97] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-opacity dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_16px_40px_-12px_rgb(0_0_0/0.7)]">
              <Miniature view={view} />
              <Menu.RadioGroup
                aria-label="Layout"
                className="my-1.5 grid grid-cols-2 gap-1"
                onValueChange={(layout) => set({ layout })}
                value={view.layout}
              >
                {(
                  [
                    ["list", "List", Rows3],
                    ["board", "Board", Columns3],
                  ] as const
                ).map(([layout, label, Icon]) => (
                  <Menu.RadioItem
                    className="relative flex h-9 cursor-default select-none items-center justify-center gap-2 rounded-[10px] font-medium text-sm text-zinc-500 outline-none data-checked:text-zinc-900 data-highlighted:text-zinc-900 data-highlighted:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)] dark:text-zinc-400 dark:data-checked:text-zinc-50 dark:data-highlighted:text-zinc-50 dark:data-highlighted:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16)]"
                    key={layout}
                    value={layout}
                  >
                    {view.layout === layout && (
                      <motion.span
                        className="absolute inset-0 -z-0 rounded-[10px] bg-zinc-100 dark:bg-zinc-800"
                        layoutId={`${id}-layout`}
                        transition={{ ...SPRING, duration: 0.3, bounce: 0 }}
                      />
                    )}
                    <Icon aria-hidden="true" className="relative size-4" />
                    <span className="relative">{label}</span>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
              <Menu.Item
                className={ITEM}
                closeOnClick={false}
                onClick={() =>
                  set({
                    sort: SORTS[(SORTS.indexOf(view.sort) + 1) % SORTS.length],
                  })
                }
              >
                Sort by
                <span className="relative inline-grid overflow-hidden text-zinc-500 dark:text-zinc-400">
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -14, opacity: 0 }}
                      initial={{ y: 14, opacity: 0 }}
                      key={view.sort}
                      transition={{ duration: 0.2, ease: EASE_OUT }}
                    >
                      {view.sort}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </Menu.Item>
              <Menu.Separator className="mx-2.5 my-1.5 h-px bg-zinc-100 dark:bg-zinc-800" />
              {TOGGLES.map(([key, label]) => (
                <Menu.CheckboxItem
                  checked={view[key]}
                  className={cn(ITEM, "group")}
                  key={key}
                  onCheckedChange={(checked) => set({ [key]: checked })}
                >
                  {label}
                  <span
                    aria-hidden="true"
                    className="flex h-[18px] w-[30px] items-center rounded-full bg-zinc-300 p-0.5 transition-colors duration-150 group-data-checked:bg-orange-500 dark:bg-zinc-600 dark:group-data-checked:bg-orange-500"
                  >
                    <span className="size-3.5 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.2)] transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-data-checked:translate-x-3" />
                  </span>
                </Menu.CheckboxItem>
              ))}
              <Menu.Separator className="mx-2.5 my-1.5 h-px bg-zinc-100 dark:bg-zinc-800" />
              <Menu.Item
                className={cn(
                  ITEM,
                  "text-zinc-600 data-disabled:text-zinc-400 dark:text-zinc-300 dark:data-disabled:text-zinc-600"
                )}
                closeOnClick={false}
                disabled={!changed}
                onClick={() => set(defaultValue)}
              >
                Reset view
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </MotionConfig>
  );
}
