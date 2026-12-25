"use client";

/**
 * @author: @dorianbaffier
 * @description: Status Menu
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Menu } from "@base-ui/react/menu";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ComponentProps, type KeyboardEvent, useState } from "react";
import { cn } from "@/lib/utils";

export interface Status {
  id: string;
  label: string;
  /** How full the ring is, from 0 to 1. */
  progress: number;
  /** Any CSS colour. */
  color: string;
  dashed?: boolean;
}

const STATUSES: Status[] = [
  {
    id: "backlog",
    label: "Backlog",
    progress: 0,
    color: "#8b8b93",
    dashed: true,
  },
  { id: "todo", label: "To do", progress: 0, color: "#8b8b93" },
  { id: "doing", label: "In progress", progress: 0.5, color: "#ea580c" },
  { id: "review", label: "In review", progress: 0.75, color: "#0284c7" },
  { id: "done", label: "Done", progress: 1, color: "#059669" },
];

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const FILL = { type: "spring", duration: 0.4, bounce: 0 } as const;

function Ring({ status, className }: { status: Status; className?: string }) {
  const done = status.progress === 1;
  return (
    <svg
      aria-hidden="true"
      className={cn("size-4 shrink-0", className)}
      fill="none"
      viewBox="0 0 16 16"
    >
      <motion.circle
        animate={{ stroke: status.color }}
        cx="8"
        cy="8"
        initial={false}
        r="6.5"
        strokeDasharray={status.dashed ? "2.4 2.14" : undefined}
        strokeWidth="1.5"
        transition={{ duration: 0.2 }}
      />
      {/* A thick stroke on a small circle reads as a filled pie. */}
      <motion.circle
        animate={{
          stroke: status.color,
          pathLength: status.progress,
          opacity: status.progress ? 1 : 0,
          r: done ? 3.25 : 2,
          strokeWidth: done ? 6.5 : 4,
        }}
        cx="8"
        cy="8"
        initial={false}
        style={{ rotate: -90, transformOrigin: "8px 8px" }}
        transition={{ ...FILL, opacity: { duration: 0.1 } }}
      />
      <motion.path
        animate={{ pathLength: done ? 1 : 0, opacity: done ? 1 : 0 }}
        className="stroke-white dark:stroke-zinc-900"
        d="m5.2 8.2 2 2 3.6-4"
        initial={false}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
        transition={{ ...FILL, opacity: { duration: 0.1 } }}
      />
    </svg>
  );
}

export interface StatusMenuProps
  extends Omit<
    ComponentProps<typeof Menu.Trigger>,
    "children" | "defaultValue" | "value"
  > {
  statuses?: Status[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
}

export default function StatusMenu({
  statuses = STATUSES,
  value,
  defaultValue = "todo",
  onValueChange,
  className,
  ...props
}: StatusMenuProps) {
  const [open, setOpen] = useState(false);
  const [local, setLocal] = useState(defaultValue);
  const [preview, setPreview] = useState<string | null>(null);
  const current = value ?? local;
  const shownId = (open && preview) || current;
  const index = Math.max(
    0,
    statuses.findIndex((status) => status.id === shownId)
  );
  const shown = statuses[index];
  // The label rolls the way you move through the list.
  const [last, setLast] = useState({ index, direction: 1 });
  if (last.index !== index) {
    setLast({ index, direction: index > last.index ? 1 : -1 });
  }
  const direction = last.direction;

  const pick = (id: string) => {
    setLocal(id);
    onValueChange?.(id);
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const status = statuses[Number(event.key) - 1];
    if (status && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      event.stopPropagation();
      setPreview(status.id);
      pick(status.id);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <Menu.Root
        onOpenChange={(next) => {
          setOpen(next);
          setPreview(null);
        }}
        open={open}
      >
        <Menu.Trigger
          aria-label={`Status: ${statuses.find((s) => s.id === current)?.label}`}
          className={cn(
            "flex h-9 w-36 items-center gap-2 rounded-xl bg-white pr-2.5 pl-3 text-sm text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.1),0_1px_2px_rgb(0_0_0/0.05)] transition-colors duration-150 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-400 data-popup-open:bg-zinc-50 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.12)] dark:data-popup-open:bg-zinc-800 dark:hover:bg-zinc-800",
            className
          )}
          {...props}
        >
          <Ring status={shown} />
          <span className="relative h-5 flex-1 overflow-hidden text-left font-medium leading-5">
            <AnimatePresence custom={direction} initial={false}>
              <motion.span
                animate="rest"
                className="absolute inset-0"
                custom={direction}
                exit="exit"
                initial="enter"
                key={shown.id}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                variants={{
                  enter: (d: number) => ({ y: d * 16, opacity: 0 }),
                  rest: { y: 0, opacity: 1 },
                  exit: (d: number) => ({ y: d * -16, opacity: 0 }),
                }}
              >
                {shown.label}
              </motion.span>
            </AnimatePresence>
          </span>
          <ChevronDown
            aria-hidden="true"
            className="size-3.5 text-zinc-400 dark:text-zinc-500"
          />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner align="start" className="z-50" sideOffset={6}>
            <Menu.Popup
              className="w-52 origin-(--transform-origin) rounded-2xl bg-white p-1.5 text-zinc-900 shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_16px_40px_-12px_rgb(0_0_0/0.25)] outline-none transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.97] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-opacity dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_16px_40px_-12px_rgb(0_0_0/0.7)]"
              onKeyDownCapture={onKeyDown}
              onMouseLeave={() => setPreview(null)}
            >
              <Menu.RadioGroup onValueChange={pick} value={current}>
                {statuses.map((status, position) => (
                  <Menu.RadioItem
                    className="flex h-9 cursor-default select-none items-center gap-2.5 rounded-[10px] px-2.5 text-sm outline-none data-highlighted:bg-zinc-100 dark:data-highlighted:bg-zinc-800"
                    key={status.id}
                    onFocus={() => setPreview(status.id)}
                    onMouseMove={() => setPreview(status.id)}
                    value={status.id}
                  >
                    <Ring status={status} />
                    <span
                      className={cn(
                        "flex-1",
                        status.id === current && "font-medium"
                      )}
                    >
                      {status.label}
                    </span>
                    <kbd className="font-sans text-xs text-zinc-400 tabular-nums dark:text-zinc-500">
                      {position + 1}
                    </kbd>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </MotionConfig>
  );
}
