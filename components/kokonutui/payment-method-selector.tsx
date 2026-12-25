"use client";

/**
 * @author: @dorianbaffier
 * @description: Payment Method Selector
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { CreditCard, Landmark } from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { type ComponentProps, type ReactNode, useId, useState } from "react";
import { cn } from "@/lib/utils";

export interface PaymentMethod {
  value: string;
  label: string;
  icon: ReactNode;
  /** One line shown once it's picked. */
  note: string;
  /** What the pay button says, and wears. */
  action: ReactNode;
  /** Tailwind classes for the button. */
  tone: string;
  /** Puts the amount after the words. */
  showAmount?: boolean;
}

export interface PaymentMethodSelectorProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  label?: string;
  methods?: PaymentMethod[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  amount?: number;
  /** Currency code, such as "EUR". */
  currency?: string;
  /** BCP 47 locale for the amount, such as "fr-FR". */
  locale?: string;
  /** Runs with the `value` of the picked method. */
  onPay?: (method: string) => void;
  /** Name of the field in a form. */
  name?: string;
}

const EASE = [0.32, 0.72, 0, 1] as const;

const Apple = ({ className }: { className?: string }) => (
  <svg aria-hidden="true" className={className} viewBox="0 0 814 1000">
    <path
      d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"
      fill="currentColor"
    />
  </svg>
);

const PayPal = ({ className }: { className?: string }) => (
  <svg aria-hidden="true" className={className} viewBox="7 3 37.4 45">
    <path
      d="M38.914 13.35c0 5.574-5.144 12.15-12.927 12.15H18.49l-.368 2.322L16.373 39H7.056l5.605-36h15.095c5.083 0 9.082 2.833 10.555 6.77a9.687 9.687 0 0 1 .603 3.58z"
      fill="#002991"
    />
    <path
      d="M44.284 23.7A12.894 12.894 0 0 1 31.53 34.5h-5.206L24.157 48H14.89l1.483-9 1.75-11.178.367-2.322h7.497c7.773 0 12.927-6.576 12.927-12.15 3.825 1.974 6.055 5.963 5.37 10.35z"
      fill="#60CDFF"
    />
    <path
      d="M38.914 13.35C37.31 12.511 35.365 12 33.248 12h-12.64L18.49 25.5h7.497c7.773 0 12.927-6.576 12.927-12.15z"
      fill="#008CFF"
    />
  </svg>
);

const DEMO_METHODS: PaymentMethod[] = [
  {
    value: "card",
    label: "Card",
    icon: <CreditCard className="size-[18px]" strokeWidth={1.75} />,
    note: "Ending in 4242, expires 09/28",
    action: "Pay",
    showAmount: true,
    tone: "bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900",
  },
  {
    value: "apple",
    label: "Apple Pay",
    icon: <Apple className="-mt-0.5 size-4" />,
    note: "Confirm with Face ID on the next step",
    action: (
      <>
        Pay with <Apple className="-mt-0.5 size-[15px]" />
      </>
    ),
    tone: "bg-black text-white dark:bg-white dark:text-black",
  },
  {
    value: "paypal",
    label: "PayPal",
    icon: <PayPal className="h-4" />,
    note: "Opens PayPal, then brings you back here",
    action: "Continue to PayPal",
    tone: "bg-[#0070e0] text-white",
  },
  {
    value: "bank",
    label: "Bank transfer",
    icon: <Landmark className="size-[18px]" strokeWidth={1.75} />,
    note: "One to two days, details by email",
    action: "Get bank details",
    tone: "bg-emerald-700 text-white dark:bg-emerald-600",
  },
];

/**
 * Payment methods in one card. The picked row opens to say what happens
 * next, and the pay button changes its words and color to match.
 */
export default function PaymentMethodSelector({
  label = "Pay with",
  methods = DEMO_METHODS,
  value: controlled,
  defaultValue = "card",
  onValueChange,
  amount = 48,
  currency = "USD",
  locale = "en-US",
  onPay,
  name,
  className,
  ...props
}: PaymentMethodSelectorProps) {
  const id = useId();
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const price = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
  const picked = methods.find((m) => m.value === value) ?? methods[0];

  return (
    <MotionConfig reducedMotion="user">
      <div
        {...props}
        className={cn(
          "w-full max-w-[380px] rounded-[28px] bg-white p-2 ring-1 ring-black/[0.08] dark:bg-zinc-900 dark:ring-white/10",
          className
        )}
      >
        <div className="flex items-baseline justify-between px-4 pt-3 pb-2">
          <p
            className="font-semibold text-[16px] text-zinc-900 tracking-tight dark:text-zinc-50"
            id={id}
          >
            {label}
          </p>
          <p className="text-[15px] text-zinc-900 tabular-nums dark:text-zinc-50">
            {price}
          </p>
        </div>
        <RadioGroup
          aria-labelledby={id}
          name={name}
          onValueChange={(next) => {
            setInner(next as string);
            onValueChange?.(next as string);
          }}
          value={value}
        >
          {methods.map((method) => {
            const on = method.value === value;
            return (
              // biome-ignore lint/a11y/noLabelWithoutControl: the radio is inside
              <label
                className={cn(
                  "block cursor-pointer select-none rounded-[20px] px-4 transition-colors duration-200",
                  on
                    ? "bg-zinc-100 dark:bg-white/[0.07]"
                    : "hover:bg-zinc-50 dark:hover:bg-white/[0.03]"
                )}
                key={method.value}
              >
                <span className="flex h-[52px] items-center gap-3">
                  <span className="flex w-5 justify-center text-zinc-900 dark:text-zinc-100">
                    {method.icon}
                  </span>
                  <span className="flex-1 font-medium text-[15px] text-zinc-900 dark:text-zinc-50">
                    {method.label}
                  </span>
                  <Radio.Root
                    className="group/radio flex size-5 cursor-pointer items-center justify-center rounded-full outline-none ring-[1.5px] ring-zinc-400 ring-inset transition-[background-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-zinc-900 focus-visible:outline-offset-2 data-checked:bg-zinc-900 data-checked:ring-zinc-900 dark:ring-zinc-500 dark:data-checked:bg-zinc-50 dark:data-checked:ring-zinc-50 dark:focus-visible:outline-zinc-50"
                    value={method.value}
                  >
                    <span className="size-2 scale-50 rounded-full bg-white opacity-0 transition-[scale,opacity] duration-200 ease-[cubic-bezier(0.34,1.4,0.64,1)] group-data-checked/radio:scale-100 group-data-checked/radio:opacity-100 dark:bg-zinc-900" />
                  </Radio.Root>
                </span>
                <motion.span
                  animate={{ height: on ? 30 : 0, opacity: on ? 1 : 0 }}
                  className="block overflow-hidden"
                  initial={false}
                  transition={{ duration: 0.26, ease: EASE }}
                >
                  <span className="-mt-1 block truncate pl-8 text-[13.5px] text-zinc-600 leading-5 dark:text-zinc-400">
                    {method.note}
                  </span>
                </motion.span>
              </label>
            );
          })}
        </RadioGroup>
        <button
          className={cn(
            "mt-2 flex h-[52px] w-full items-center justify-center overflow-hidden rounded-[20px] font-medium text-[15px] outline-none transition-[background-color,color,filter] duration-300 hover:brightness-110 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 dark:focus-visible:ring-zinc-50 dark:focus-visible:ring-offset-zinc-900",
            picked.tone
          )}
          onClick={() => onPay?.(picked.value)}
          type="button"
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              className="flex items-center gap-1.5"
              exit={{ opacity: 0, y: -10, filter: "blur(3px)" }}
              initial={{ opacity: 0, y: 10, filter: "blur(3px)" }}
              key={picked.value}
              transition={{ duration: 0.24, ease: EASE }}
            >
              {picked.action}
              {picked.showAmount ? (
                <span className="tabular-nums">{price}</span>
              ) : null}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
    </MotionConfig>
  );
}
