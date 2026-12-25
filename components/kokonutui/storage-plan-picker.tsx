"use client";

/**
 * @author: @dorianbaffier
 * @description: Storage Plan Picker
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ComponentProps, useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface StoragePlan {
  value: string;
  label: string;
  /** Room in GB. */
  size: number;
  /** Per month. Zero reads "Free". */
  price: number;
}

export interface StorageUse {
  label: string;
  /** Space taken in GB. */
  size: number;
  /** Tailwind background class. */
  color: string;
}

export interface StoragePlanPickerProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  label?: string;
  plans?: StoragePlan[];
  used?: StorageUse[];
  /** GB added in a normal month, for the "lasts" line. */
  monthly?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Currency code, such as "EUR". */
  currency?: string;
  /** BCP 47 locale for prices, such as "fr-FR". */
  locale?: string;
  /** Name of the field in a form. */
  name?: string;
}

const DEMO_PLANS: StoragePlan[] = [
  { value: "15", label: "15 GB", size: 15, price: 0 },
  { value: "50", label: "50 GB", size: 50, price: 1 },
  { value: "200", label: "200 GB", size: 200, price: 3 },
  { value: "2000", label: "2 TB", size: 2000, price: 10 },
];

const DEMO_USED: StorageUse[] = [
  { label: "Photos", size: 21.4, color: "bg-rose-500" },
  { label: "Videos", size: 11.9, color: "bg-sky-500" },
  { label: "Files", size: 4.9, color: "bg-emerald-500" },
];

const EASE = [0.32, 0.72, 0, 1] as const;

/** Whole amounts drop the cents: "$3", but "$3.50". */
const money = (amount: number, currency: string, locale: string) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    ...(Number.isInteger(amount) ? { minimumFractionDigits: 0 } : null),
  }).format(amount);

const lasts = (free: number, monthly: number) => {
  const months = Math.floor(free / monthly);
  if (months < 1) {
    return "Full this month";
  }
  if (months < 12) {
    return `Lasts about ${months} ${months === 1 ? "month" : "months"}`;
  }
  const years = Math.floor(months / 12);
  return years > 10
    ? "Lasts more than 10 years"
    : `Lasts about ${years} ${years === 1 ? "year" : "years"}`;
};

/**
 * Pick a size and see your own files inside it. The bar redraws to the scale
 * of the plan, and plans you already outgrew can't be picked.
 */
export default function StoragePlanPicker({
  label = "Storage",
  plans = DEMO_PLANS,
  used = DEMO_USED,
  monthly = 2.4,
  value: controlled,
  defaultValue = "50",
  onValueChange,
  currency = "USD",
  locale = "en-US",
  name,
  className,
  ...props
}: StoragePlanPickerProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const plan = plans.find((p) => p.value === value) ?? plans[0];
  const total = used.reduce((sum, u) => sum + u.size, 0);
  const free = Math.max(0, plan.size - total);

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn(
          "w-full max-w-[400px] rounded-[28px] bg-white p-5 ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10",
          className
        )}
      >
        <div className="flex items-baseline justify-between">
          <p
            className="font-semibold text-[16px] text-zinc-900 tracking-tight dark:text-zinc-50"
            id={id}
          >
            {label}
          </p>
          <p className="text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400">
            {total.toFixed(1)} GB used
          </p>
        </div>

        <div className="mt-4 flex h-9 gap-[2px] overflow-hidden rounded-xl bg-zinc-100 dark:bg-white/[0.07]">
          {used.map((u) => (
            <motion.span
              animate={{
                width: `${Math.max(0.6, Math.min(100, (u.size / plan.size) * 100))}%`,
              }}
              className={cn("h-full rounded-[3px]", u.color)}
              initial={false}
              key={u.label}
              transition={{ duration: 0.5, ease: EASE }}
            />
          ))}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[13px]">
          <span className="flex gap-3">
            {used.map((u) => (
              <span
                className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400"
                key={u.label}
              >
                <span className={cn("size-2 rounded-full", u.color)} />
                {u.label}
              </span>
            ))}
          </span>
          <span
            aria-live="polite"
            className="relative flex justify-end overflow-hidden whitespace-nowrap text-zinc-900 dark:text-zinc-100"
          >
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                initial={{ opacity: 0, y: 8 }}
                key={plan.value}
                transition={{ duration: 0.2, ease: EASE }}
              >
                {lasts(free, monthly)}
              </motion.span>
            </AnimatePresence>
          </span>
        </div>

        <RadioGroup
          aria-labelledby={id}
          className="mt-5 grid gap-1.5"
          name={name}
          onValueChange={(next) => {
            setInner(next as string);
            onValueChange?.(next as string);
          }}
          style={{
            gridTemplateColumns: `repeat(${plans.length}, minmax(0, 1fr))`,
          }}
          value={value}
        >
          {plans.map((p) => {
            const small = p.size < total;
            const on = p.value === value;
            const price = p.price
              ? `${money(p.price, currency, locale)}/mo`
              : "Free";
            return (
              <Radio.Root
                aria-label={`${p.label}, ${small ? "too small for your files" : price}`}
                className={cn(
                  "relative flex h-[72px] select-none flex-col items-center justify-center gap-0.5 rounded-2xl outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100",
                  small
                    ? "cursor-not-allowed text-zinc-500 dark:text-zinc-500"
                    : "cursor-pointer text-zinc-900 dark:text-zinc-50",
                  !(small || on) &&
                    "hover:bg-zinc-50 dark:hover:bg-white/[0.05]"
                )}
                disabled={small}
                key={p.value}
                nativeButton
                render={<button type="button" />}
                value={p.value}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-2xl ring-1 ring-black/[0.09] ring-inset dark:ring-white/[0.12]"
                />
                {on ? (
                  <motion.span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-2xl ring-2 ring-zinc-900 ring-inset dark:ring-zinc-50"
                    layoutId={`${id}-ring`}
                    transition={{ type: "spring", stiffness: 480, damping: 38 }}
                  />
                ) : null}
                <span className="font-semibold text-[15px] tabular-nums tracking-tight">
                  {p.label}
                </span>
                <span
                  className={cn(
                    "text-[12.5px]",
                    !small && "text-zinc-500 dark:text-zinc-400"
                  )}
                >
                  {small ? "Too small" : price}
                </span>
              </Radio.Root>
            );
          })}
        </RadioGroup>
      </div>
    </MotionConfig>
  );
}
