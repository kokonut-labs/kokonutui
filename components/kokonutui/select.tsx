"use client";

/**
 * @author: @dorianbaffier
 * @description: Select
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Select as BaseSelect } from "@base-ui/react/select";
import { Check, ChevronsUpDown } from "lucide-react";
import {
  type ComponentProps,
  type CSSProperties,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  /** Second line, under the label. */
  description?: string;
  /** Short text on the right, such as a price. */
  meta?: string;
  /** Writes `meta` in green, for "Free" and the like. */
  highlight?: boolean;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  label?: string;
  /** Best with three to eight. */
  options?: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Name of the field in a form. */
  name?: string;
  disabled?: boolean;
}

/** Every row is as tall as the field, so a row can sit exactly on it. */
const ROW = 60;
const PAD = 4;
/** The least room left between the list and the edge of the window. */
const EDGE = 8;

const DEMO_OPTIONS: SelectOption[] = [
  {
    value: "pickup",
    label: "Pick up in store",
    description: "Ready in 2 hours",
    meta: "Free",
    highlight: true,
  },
  {
    value: "standard",
    label: "Standard",
    description: "Arrives in 3 to 4 days",
    meta: "Free",
    highlight: true,
  },
  {
    value: "express",
    label: "Express",
    description: "Arrives in 2 days",
    meta: "$9",
  },
  {
    value: "morning",
    label: "Tomorrow morning",
    description: "Before 10:00",
    meta: "$18",
  },
];

function Row({ option }: { option: SelectOption }) {
  return (
    <>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate font-medium text-[15px] text-zinc-900 leading-5 dark:text-zinc-50">
          {option.label}
        </span>
        {option.description ? (
          <span className="block truncate text-[13px] text-zinc-600 leading-[18px] dark:text-zinc-400">
            {option.description}
          </span>
        ) : null}
      </span>
      {option.meta ? (
        <span
          className={cn(
            "shrink-0 text-[14px] tabular-nums",
            option.highlight
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-zinc-900 dark:text-zinc-100"
          )}
        >
          {option.meta}
        </span>
      ) : null}
    </>
  );
}

/**
 * The list unfolds out of the field. The row you have stays exactly where it
 * is; the others open above and below it, and the one you pick slides home.
 */
export default function Select({
  label = "Delivery",
  options = DEMO_OPTIONS,
  value: controlled,
  defaultValue = "standard",
  onValueChange,
  name,
  disabled,
  className,
  ...props
}: SelectProps) {
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // Where the list was hung when it opened: the row over the field, and how
  // far it had to move to fit the window. It keeps hanging there while it
  // folds, and only slides by the difference to the row just picked.
  const [hung, setHung] = useState({ row: index, shift: 0 });

  const hang = () => {
    const box = trigger.current?.getBoundingClientRect();
    if (!box) {
      return;
    }
    const top = box.top - index * ROW - PAD;
    const bottom = top + options.length * ROW + PAD * 2;
    const over = Math.max(0, bottom - (window.innerHeight - EDGE));
    // Up if it runs off the bottom, but never past the top.
    setHung({ row: index, shift: Math.max(EDGE - top, -over, 0) || -over });
  };

  const vars = {
    "--from-top": `${index * ROW + PAD}px`,
    "--from-bottom": `${(options.length - 1 - index) * ROW + PAD}px`,
    "--home": `${(hung.row - index) * ROW - hung.shift}px`,
  } as CSSProperties;

  return (
    <div {...props} className={cn("w-full max-w-[360px]", className)}>
      <BaseSelect.Root
        disabled={disabled}
        items={options}
        modal={false}
        name={name}
        onOpenChange={(next) => {
          if (next) {
            hang();
          }
          setOpen(next);
        }}
        onValueChange={(next) => {
          if (next) {
            setInner(next);
            onValueChange?.(next);
          }
        }}
        open={open}
        value={value}
      >
        <BaseSelect.Label className="mb-2 block font-medium text-[13px] text-zinc-600 dark:text-zinc-400">
          {label}
        </BaseSelect.Label>
        <BaseSelect.Trigger
          className="flex w-full select-none items-center gap-3 rounded-2xl bg-white pr-3 pl-4 outline-none ring-1 ring-black/[0.12] transition-shadow duration-150 hover:ring-black/20 focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:cursor-not-allowed disabled:opacity-50 data-popup-open:ring-transparent dark:bg-zinc-900 dark:ring-white/[0.14] dark:data-popup-open:ring-transparent dark:focus-visible:ring-zinc-100 dark:hover:ring-white/25"
          ref={trigger}
        >
          <span className="flex h-[60px] min-w-0 flex-1 items-center gap-3">
            <Row option={options[index]} />
          </span>
          <ChevronsUpDown
            aria-hidden="true"
            className="size-4 shrink-0 text-zinc-400"
          />
        </BaseSelect.Trigger>
        <BaseSelect.Portal>
          <BaseSelect.Positioner
            align="start"
            alignItemWithTrigger={false}
            className="z-50 outline-none"
            collisionAvoidance={{ side: "none", align: "none" }}
            side="bottom"
            sideOffset={({ anchor }) =>
              hung.shift - (anchor.height + hung.row * ROW + PAD)
            }
          >
            {/* Closing is timed by the popup's own transition, so it needs one
                even when the row stays put: the opacity step you can't see. */}
            <BaseSelect.Popup
              className="group/popup relative w-(--anchor-width) outline-none transition-[translate,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] data-ending-style:translate-y-(--home) data-starting-style:translate-y-(--home) data-ending-style:opacity-[0.99] data-ending-style:duration-250 motion-reduce:transition-none"
              style={vars}
            >
              {/* The sheet and the rows are cut to the same shape, apart, so
                  the sheet can keep its shadow. */}
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-[20px] bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.09),0_16px_40px_-8px_rgb(0_0_0/0.18),0_2px_6px_rgb(0_0_0/0.05)] transition-[top,bottom,border-radius,box-shadow] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-data-ending-style/popup:top-(--from-top) group-data-starting-style/popup:top-(--from-top) group-data-ending-style/popup:bottom-(--from-bottom) group-data-starting-style/popup:bottom-(--from-bottom) group-data-ending-style/popup:rounded-2xl group-data-starting-style/popup:rounded-2xl group-data-ending-style/popup:shadow-[0_0_0_1px_rgb(0_0_0/0.12),0_16px_40px_-8px_rgb(0_0_0/0),0_2px_6px_rgb(0_0_0/0)] group-data-ending-style/popup:duration-250 motion-reduce:transition-none dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_16px_40px_-8px_rgb(0_0_0/0.7),0_2px_6px_rgb(0_0_0/0.3)] dark:group-data-ending-style/popup:shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_16px_40px_-8px_rgb(0_0_0/0),0_2px_6px_rgb(0_0_0/0)]"
              />
              <div className="relative transition-[clip-path] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] [clip-path:inset(0_0_0_0_round_20px)] group-data-ending-style/popup:duration-250 motion-reduce:transition-none group-data-ending-style/popup:[clip-path:inset(var(--from-top)_0_var(--from-bottom)_0_round_16px)] group-data-starting-style/popup:[clip-path:inset(var(--from-top)_0_var(--from-bottom)_0_round_16px)]">
                <BaseSelect.List className="p-1">
                  {options.map((option) => (
                    <BaseSelect.Item
                      className="group/item flex h-[60px] cursor-default select-none items-center gap-3 rounded-2xl pr-2 pl-3 outline-none data-highlighted:bg-zinc-100 data-disabled:opacity-45 dark:data-highlighted:bg-white/[0.07]"
                      disabled={option.disabled}
                      key={option.value}
                      label={option.label}
                      value={option.value}
                    >
                      <Row option={option} />
                      <span className="flex size-4 shrink-0 items-center justify-center">
                        <BaseSelect.ItemIndicator>
                          <Check
                            aria-hidden="true"
                            className="size-4 text-zinc-900 dark:text-zinc-50"
                            strokeWidth={2.25}
                          />
                        </BaseSelect.ItemIndicator>
                      </span>
                    </BaseSelect.Item>
                  ))}
                </BaseSelect.List>
              </div>
            </BaseSelect.Popup>
          </BaseSelect.Positioner>
        </BaseSelect.Portal>
      </BaseSelect.Root>
    </div>
  );
}
