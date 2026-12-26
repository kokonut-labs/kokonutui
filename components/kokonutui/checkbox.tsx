"use client";

/**
 * @author: @dorianbaffier
 * @description: Checkbox
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { type ComponentProps, useState } from "react";
import { cn } from "@/lib/utils";

export interface CheckItem {
  value: string;
  label: string;
}

export interface ChecklistProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue" | "title"> {
  title?: string;
  items?: CheckItem[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Name of the field in a form. Sends the `value` of each ticked item. */
  name?: string;
}

const DEMO_ITEMS: CheckItem[] = [
  { value: "passport", label: "Passport, valid for six more months" },
  { value: "checkin", label: "Check in online and save the boarding pass" },
  {
    value: "bank",
    label: "Tell the bank I’m travelling, so the card isn’t blocked in Seoul",
  },
  { value: "adapter", label: "Plug adapter" },
  { value: "keys", label: "Leave the spare keys with Hana" },
];

/** One pen stroke: a tick that runs past the box, the way people draw it. */
export function Checkbox({
  className,
  children,
  ...props
}: ComponentProps<typeof BaseCheckbox.Root>) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: the checkbox is inside
    <label
      className={cn(
        "group/ink flex cursor-pointer select-none items-start gap-3.5 py-2.5",
        className
      )}
    >
      <BaseCheckbox.Root
        {...props}
        className="group/box relative mt-px size-[22px] shrink-0 cursor-pointer rounded-[7px] outline-none ring-[1.5px] ring-zinc-400 ring-inset transition-shadow duration-150 focus-visible:ring-2 focus-visible:ring-blue-600 group-hover/ink:ring-zinc-600 data-checked:ring-zinc-300 dark:ring-zinc-500 dark:data-checked:ring-zinc-700 dark:group-hover/ink:ring-zinc-300 dark:focus-visible:ring-blue-400"
      >
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 -left-1 h-[34px] w-[34px] overflow-visible text-blue-700 dark:text-blue-400"
          fill="none"
          viewBox="0 0 34 34"
        >
          <path
            className="opacity-0 transition-[stroke-dashoffset,opacity] duration-150 ease-out [stroke-dasharray:1] [stroke-dashoffset:1] group-data-checked/box:opacity-100 group-data-checked/box:duration-[280ms] group-data-checked/box:ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none group-data-checked/box:[stroke-dashoffset:0]"
            d="M8.6 18.4c1.9 1.5 3.6 3.6 5 6.2 3-7.6 7.7-14.2 15.2-20.4"
            pathLength={1}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.6"
          />
        </svg>
      </BaseCheckbox.Root>
      <span className="min-w-0 text-[15px] text-zinc-900 leading-6 transition-colors duration-300 group-has-data-checked/ink:text-zinc-500 dark:text-zinc-100 dark:group-has-data-checked/ink:text-zinc-400">
        <span className="bg-[length:0%_1.5px] bg-[linear-gradient(var(--color-blue-700),var(--color-blue-700))] bg-[position:0_58%] bg-no-repeat transition-[background-size] duration-150 ease-out group-has-data-checked/ink:bg-[length:100%_1.5px] group-has-data-checked/ink:delay-150 group-has-data-checked/ink:duration-[420ms] group-has-data-checked/ink:ease-[cubic-bezier(0.65,0,0.35,1)] motion-reduce:transition-none dark:bg-[linear-gradient(var(--color-blue-400),var(--color-blue-400))]">
          {children}
        </span>
      </span>
    </label>
  );
}

/**
 * A checklist ticked with a pen: the tick runs past its box, then the same
 * ink strikes the words out line by line.
 */
export default function Checklist({
  title = "Before the flight",
  items = DEMO_ITEMS,
  value: controlled,
  defaultValue = ["passport"],
  onValueChange,
  name,
  className,
  ...props
}: ChecklistProps) {
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const left = items.filter((item) => !value.includes(item.value)).length;

  return (
    <div
      {...props}
      className={cn(
        "w-full max-w-[380px] rounded-3xl bg-white px-6 pt-5 pb-3.5 ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10",
        className
      )}
    >
      <div className="mb-1.5 flex items-baseline justify-between gap-4">
        <p className="font-semibold text-[16px] text-zinc-900 tracking-tight dark:text-zinc-50">
          {title}
        </p>
        <p
          aria-live="polite"
          className="text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400"
        >
          {left ? `${left} left` : "All done"}
        </p>
      </div>
      <fieldset>
        <legend className="sr-only">{title}</legend>
        {items.map((item) => (
          <Checkbox
            checked={value.includes(item.value)}
            key={item.value}
            name={name}
            onCheckedChange={(on) => {
              const next = on
                ? [...value, item.value]
                : value.filter((v) => v !== item.value);
              setInner(next);
              onValueChange?.(next);
            }}
            value={item.value}
          >
            {item.label}
          </Checkbox>
        ))}
      </fieldset>
    </div>
  );
}
