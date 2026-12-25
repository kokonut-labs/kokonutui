"use client";

/**
 * @author: @dorianbaffier
 * @description: Faceted Filter
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown, Search } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ComponentProps, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface FilterOption {
  value: string;
  label: string;
  /** Swatch color, as a 6-digit hex. */
  color: string;
  /** How many results carry it. */
  count: number;
}

export interface FacetedFilterProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  label?: string;
  options?: FilterOption[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** What is being counted, singular and plural. */
  noun?: [one: string, many: string];
}

const DEMO_OPTIONS: FilterOption[] = [
  { value: "oat", label: "Oat", color: "#e6dcc8", count: 24 },
  { value: "clay", label: "Clay", color: "#c4714f", count: 11 },
  { value: "moss", label: "Moss", color: "#6b7a4b", count: 18 },
  { value: "ink", label: "Ink", color: "#232a3b", count: 42 },
  { value: "sky", label: "Sky", color: "#9cc3e0", count: 15 },
  { value: "rose", label: "Rose", color: "#e3a3ab", count: 9 },
  { value: "plum", label: "Plum", color: "#5d3350", count: 6 },
];

const SPRING = { type: "spring", stiffness: 520, damping: 34 } as const;
const STACK = 4;

/** Digits roll the way the number moved. */
function Rolling({ value }: { value: number }) {
  const last = useRef(value);
  const up = value >= last.current;
  last.current = value;
  return (
    <span className="relative inline-flex overflow-hidden tabular-nums">
      <AnimatePresence custom={up} initial={false} mode="popLayout">
        <motion.span
          animate="on"
          custom={up}
          exit="out"
          initial="in"
          key={value}
          transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
          variants={{
            in: (dir: boolean) => ({ y: dir ? 12 : -12, opacity: 0 }),
            on: { y: 0, opacity: 1 },
            out: (dir: boolean) => ({ y: dir ? -12 : 12, opacity: 0 }),
          }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * A filter that stays one button. What you pick stacks up on the button as
 * swatches, the footer counts what's left, and Only drops everything else.
 */
export default function FacetedFilter({
  label = "Color",
  options = DEMO_OPTIONS,
  value: controlled,
  defaultValue = ["oat", "moss"],
  onValueChange,
  noun = ["product", "products"],
  className,
  ...props
}: FacetedFilterProps) {
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const [open, setOpen] = useState(false);
  // Picked ones lead the list, but only from one opening to the next: rows
  // never move while you're choosing.
  const [order, setOrder] = useState(options);

  const change = (next: string[]) => {
    setInner(next);
    onValueChange?.(next);
  };
  const picked = value
    .map((v) => options.find((o) => o.value === v))
    .filter((o): o is FilterOption => Boolean(o));
  const total = (picked.length ? picked : options).reduce(
    (sum, o) => sum + o.count,
    0
  );
  const summary = picked.length
    ? picked
        .slice(0, 2)
        .map((o) => o.label)
        .join(", ") + (picked.length > 2 ? ` +${picked.length - 2}` : "")
    : "Any";

  return (
    <MotionConfig reducedMotion="user">
      <div {...props} className={cn("flex w-full max-w-[272px]", className)}>
        <Combobox.Root
          autoHighlight
          items={order.map((o) => o.value)}
          itemToStringLabel={(v: string) =>
            options.find((o) => o.value === v)?.label ?? v
          }
          multiple
          onOpenChange={(next) => {
            if (next) {
              setOrder([
                ...options.filter((o) => value.includes(o.value)),
                ...options.filter((o) => !value.includes(o.value)),
              ]);
            }
            setOpen(next);
          }}
          onValueChange={change}
          open={open}
          value={value}
        >
          <Combobox.Trigger
            aria-label={`${label}: ${summary}`}
            className="flex h-10 select-none items-center gap-2 rounded-full bg-white pr-3 pl-4 text-[14px] outline-none ring-1 ring-black/[0.12] transition-shadow duration-150 hover:ring-black/20 focus-visible:ring-2 focus-visible:ring-zinc-900 data-popup-open:ring-black/25 dark:bg-zinc-900 dark:ring-white/[0.14] dark:data-popup-open:ring-white/30 dark:focus-visible:ring-zinc-100 dark:hover:ring-white/25"
          >
            <span className="text-zinc-600 dark:text-zinc-400">{label}</span>
            <span className="flex items-center">
              <AnimatePresence initial={false} mode="popLayout">
                {picked.slice(0, STACK).map((o, i) => (
                  <motion.span
                    animate={{ scale: 1, opacity: 1 }}
                    className="size-[18px] rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] ring-2 ring-white dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16)] dark:ring-zinc-900"
                    exit={{ scale: 0.6, opacity: 0 }}
                    initial={{ scale: 0.6, opacity: 0 }}
                    key={o.value}
                    layout="position"
                    style={{
                      background: o.color,
                      marginLeft: i ? -6 : 0,
                      zIndex: STACK - i,
                    }}
                    transition={SPRING}
                  />
                ))}
              </AnimatePresence>
            </span>
            <span className="whitespace-nowrap font-medium text-zinc-900 dark:text-zinc-50">
              {summary}
            </span>
            <ChevronDown aria-hidden="true" className="size-4 text-zinc-400" />
          </Combobox.Trigger>
          <Combobox.Portal>
            <Combobox.Positioner
              align="start"
              className="z-50 outline-none"
              sideOffset={8}
            >
              <Combobox.Popup
                aria-label={label}
                className="w-[272px] origin-(--transform-origin) rounded-[20px] bg-white shadow-[0_16px_40px_-8px_rgb(0_0_0/0.18),0_2px_6px_rgb(0_0_0/0.05)] outline-none ring-1 ring-black/[0.08] transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.98] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-100 dark:bg-zinc-900 dark:shadow-[0_16px_40px_-8px_rgb(0_0_0/0.7)] dark:ring-white/[0.12]"
              >
                <div className="relative border-black/[0.06] border-b dark:border-white/[0.08]">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-zinc-400"
                  />
                  <Combobox.Input
                    aria-label={`Search ${label.toLowerCase()}`}
                    className="h-11 w-full bg-transparent pr-4 pl-10 pointer-fine:text-[14px] text-base text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-50 dark:placeholder:text-zinc-400"
                    placeholder="Search"
                    spellCheck={false}
                  />
                </div>
                <Combobox.Empty className="px-4 py-5 text-[14px] text-zinc-600 empty:hidden dark:text-zinc-400">
                  Nothing by that name.
                </Combobox.Empty>
                <Combobox.List className="max-h-[min(264px,calc(var(--available-height)-98px))] overflow-y-auto overscroll-contain p-1.5 [scrollbar-width:thin] data-empty:p-0">
                  {(v: string) => {
                    const o = options.find((x) => x.value === v);
                    if (!o) {
                      return null;
                    }
                    const on = value.includes(v);
                    const alone = on && value.length === 1;
                    return (
                      <Combobox.Item
                        className="group/item flex h-9 cursor-default select-none items-center gap-3 rounded-[14px] pr-1.5 pl-2.5 text-[14px] text-zinc-800 outline-none data-highlighted:bg-zinc-100 dark:text-zinc-200 dark:data-highlighted:bg-white/[0.08]"
                        key={v}
                        value={v}
                      >
                        <span
                          className="flex size-[22px] shrink-0 items-center justify-center rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.1)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16)]"
                          style={{ background: o.color }}
                        >
                          <Check
                            aria-hidden="true"
                            className={cn(
                              "size-3.5 text-white transition-[opacity,scale] duration-150 ease-out",
                              isLight(o.color) && "text-zinc-900",
                              on
                                ? "scale-100 opacity-100"
                                : "scale-75 opacity-0"
                            )}
                            strokeWidth={3}
                          />
                        </span>
                        <span className="flex-1 truncate">{o.label}</span>
                        <span className="relative flex h-6 min-w-12 items-center justify-end pr-1.5">
                          <span
                            className={cn(
                              "text-[13px] text-zinc-600 tabular-nums dark:text-zinc-400",
                              !alone && "group-hover/item:opacity-0"
                            )}
                          >
                            {o.count}
                          </span>
                          {alone ? null : (
                            // A mouse shortcut. The keyboard path is Clear, then Enter.
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-0 right-0 flex items-center rounded-lg px-2 font-medium text-[13px] text-zinc-600 opacity-0 hover:bg-black/[0.07] hover:text-zinc-900 group-hover/item:opacity-100 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-zinc-50"
                              onClick={(event) => {
                                event.stopPropagation();
                                change([v]);
                              }}
                            >
                              Only
                            </span>
                          )}
                        </span>
                      </Combobox.Item>
                    );
                  }}
                </Combobox.List>
                <div className="flex items-center justify-between border-black/[0.06] border-t py-2 pr-2 pl-4 text-[13px] dark:border-white/[0.08]">
                  <span
                    aria-live="polite"
                    className="flex gap-1 text-zinc-600 dark:text-zinc-400"
                  >
                    <Rolling value={total} />
                    {total === 1 ? noun[0] : noun[1]}
                  </span>
                  <button
                    className="h-8 rounded-full px-3 font-medium text-zinc-900 outline-none transition-[background-color,opacity] duration-150 hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-900 disabled:opacity-40 disabled:hover:bg-transparent dark:text-zinc-50 dark:focus-visible:ring-zinc-100 dark:hover:bg-white/10"
                    disabled={picked.length === 0}
                    onClick={() => change([])}
                    type="button"
                  >
                    Clear
                  </button>
                </div>
              </Combobox.Popup>
            </Combobox.Positioner>
          </Combobox.Portal>
        </Combobox.Root>
      </div>
    </MotionConfig>
  );
}

/** Whether ink reads better than white on a swatch. */
function isLight(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = Math.floor(n / 65_536);
  const g = Math.floor(n / 256) % 256;
  const b = n % 256;
  return r * 0.299 + g * 0.587 + b * 0.114 > 150;
}
