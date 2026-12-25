"use client";

/**
 * @author: @dorianbaffier
 * @description: Checkbox Tree
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Checkbox } from "@base-ui/react/checkbox";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface CheckGroup {
  value: string;
  label: string;
  /** Each `value` has to be unique across all groups. */
  items: { value: string; label: string }[];
}

export interface CheckboxTreeProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "title"> {
  title?: string;
  groups?: CheckGroup[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Name of the field in a form. Sends the `value` of each ticked item. */
  name?: string;
}

const DEMO_GROUPS: CheckGroup[] = [
  {
    value: "customers",
    label: "Customers",
    items: [
      { value: "name", label: "Name" },
      { value: "email", label: "Email" },
      { value: "country", label: "Country" },
      { value: "since", label: "Customer since" },
    ],
  },
  {
    value: "orders",
    label: "Orders",
    items: [
      { value: "number", label: "Order number" },
      { value: "total", label: "Total paid" },
      { value: "refunds", label: "Refunds" },
    ],
  },
];

const STEP_MS = 45;

function Box({
  className,
  fill = 0,
  ...props
}: ComponentProps<typeof Checkbox.Root> & { fill?: number }) {
  return (
    <Checkbox.Root
      {...props}
      className={cn(
        "group/box relative size-5 shrink-0 cursor-pointer overflow-hidden rounded-md bg-white outline-none transition-shadow duration-150 focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 dark:bg-zinc-900 dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-zinc-900",
        className
      )}
    >
      {/* The level rises with the share of the group that is ticked. */}
      <span
        aria-hidden="true"
        className="absolute inset-0 origin-bottom bg-emerald-600 transition-[scale] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none dark:bg-emerald-500"
        style={{ scale: `1 ${fill}` }}
      />
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 rounded-md ring-[1.5px] ring-inset transition-shadow duration-150",
          fill > 0
            ? "ring-emerald-600 dark:ring-emerald-500"
            : "ring-zinc-400 group-hover/box:ring-zinc-600 dark:ring-zinc-500 dark:group-hover/box:ring-zinc-300"
        )}
      />
      <svg
        aria-hidden="true"
        className="absolute inset-0 text-white dark:text-zinc-950"
        fill="none"
        viewBox="0 0 20 20"
      >
        <path
          className="opacity-0 transition-[stroke-dashoffset] duration-100 ease-out [stroke-dasharray:1] [stroke-dashoffset:1.05] group-data-checked/box:opacity-100 group-data-checked/box:delay-100 group-data-checked/box:duration-200 motion-reduce:transition-none group-data-checked/box:[stroke-dashoffset:0]"
          d="M5.6 10.4 8.8 13.5 14.6 7"
          pathLength={1}
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="2.1"
        />
      </svg>
    </Checkbox.Root>
  );
}

/**
 * Nested checkboxes. The parent fills up like a glass as you tick what's
 * inside it, and ticking the parent runs down its branch one box at a time.
 */
export default function CheckboxTree({
  title = "Choose what to export",
  groups = DEMO_GROUPS,
  value: controlled,
  defaultValue = ["name", "email", "country", "total"],
  onValueChange,
  name,
  className,
  ...props
}: CheckboxTreeProps) {
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const latest = useRef(value);
  latest.current = value;
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const commit = (next: string[]) => {
    latest.current = next;
    setInner(next);
    onValueChange?.(next);
  };
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const toggle = (item: string, on: boolean) => {
    stop();
    commit(
      on ? [...latest.current, item] : latest.current.filter((v) => v !== item)
    );
  };
  const toggleGroup = (group: CheckGroup) => {
    stop();
    const all = group.items.every((i) => value.includes(i.value));
    const todo = group.items.filter((i) => value.includes(i.value) === all);
    todo.forEach((item, i) => {
      const run = () =>
        commit(
          all
            ? latest.current.filter((v) => v !== item.value)
            : [...new Set([...latest.current, item.value])]
        );
      if (i === 0) {
        run();
      } else {
        timers.current.push(setTimeout(run, i * STEP_MS));
      }
    });
  };

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-[340px] rounded-3xl bg-white p-5 ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10",
        className
      )}
    >
      <p className="font-semibold text-[16px] text-zinc-900 tracking-tight dark:text-zinc-50">
        {title}
      </p>
      <div className="mt-3 space-y-3">
        {groups.map((group) => {
          const count = group.items.filter((i) =>
            value.includes(i.value)
          ).length;
          const full = count === group.items.length;
          return (
            <fieldset key={group.value}>
              <legend className="sr-only">{group.label}</legend>
              {/* biome-ignore lint/a11y/noLabelWithoutControl: the checkbox is inside */}
              <label className="flex h-9 cursor-pointer select-none items-center gap-3">
                <Box
                  checked={full}
                  fill={count / group.items.length}
                  indeterminate={count > 0 && !full}
                  onCheckedChange={() => toggleGroup(group)}
                />
                <span className="flex-1 font-medium text-[15px] text-zinc-900 dark:text-zinc-50">
                  {group.label}
                </span>
                <span className="text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400">
                  {count} of {group.items.length}
                </span>
              </label>
              <div>
                {group.items.map((item, i) => {
                  const on = value.includes(item.value);
                  return (
                    // biome-ignore lint/a11y/noLabelWithoutControl: the checkbox is inside
                    <label
                      className="relative flex h-9 cursor-pointer select-none items-center gap-3 pl-9"
                      key={item.value}
                    >
                      {/* The branch: down from the parent's box, then a turn in.
                          Ticked ones sit on top, so their color runs unbroken. */}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "pointer-events-none absolute bottom-[17.25px] left-[9.25px] w-[20px] rounded-bl-[9px] border-b-[1.5px] border-l-[1.5px] transition-colors duration-200",
                          on
                            ? "z-[1] border-emerald-600 dark:border-emerald-500"
                            : "border-zinc-200 dark:border-zinc-700"
                        )}
                        style={{ height: 26.75 + i * 36 }}
                      />
                      <Box
                        checked={on}
                        fill={on ? 1 : 0}
                        name={name}
                        onCheckedChange={(next) => toggle(item.value, next)}
                        value={item.value}
                      />
                      <span className="text-[14.5px] text-zinc-700 dark:text-zinc-300">
                        {item.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>
    </div>
  );
}
