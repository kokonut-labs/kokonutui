"use client";

/**
 * @author: @dorianbaffier
 * @description: Accordion
 * @version: 1.0.0
 * @date: 2026-12-25
 * @license: MIT
 * @website: https://kokonutui.com
 * @github: https://github.com/kokonut-labs/kokonutui
 */

import { Accordion as Base } from "@base-ui/react/accordion";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useState,
} from "react";
import { cn } from "@/lib/utils";

export interface AccordionItem {
  id: string;
  question: ReactNode;
  answer: ReactNode;
}

export interface AccordionProps
  extends Omit<ComponentProps<"div">, "defaultValue"> {
  items?: AccordionItem[];
  /** Ids of the open rows, when you control them. */
  value?: string[];
  /** Ids of the rows that start open. */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Let several rows stay open at once. */
  multiple?: boolean;
}

const ITEMS: AccordionItem[] = [
  {
    id: "trial",
    question: "What happens when my trial ends?",
    answer:
      "Your projects stay exactly where they are, in read-only mode. Pick a plan whenever you're ready and everything wakes up again. We never delete work because a trial ran out.",
  },
  {
    id: "seats",
    question: "Can I add people halfway through the month?",
    answer:
      "Yes. You pay for the days they're there, not the whole month, and removing someone gives you credit on the next invoice.",
  },
  {
    id: "export",
    question: "Can I take my data with me?",
    answer:
      "Every plan can export to CSV, JSON or a full Postgres dump, from Settings, without asking us first.",
  },
  {
    id: "security",
    question: "Where is my data stored?",
    answer:
      "In Frankfurt by default, or in Virginia if you choose it when you create the workspace. Backups never leave the region you picked.",
  },
  {
    id: "refund",
    question: "Do you do refunds?",
    answer:
      "Within 30 days, for any reason, on monthly and yearly plans. Reply to your receipt and it's done the same day.",
  },
];

// A soft spring written as an easing curve, so every part is a plain CSS
// transition and can turn round halfway.
const SPRING =
  "linear(0,0.012,0.045,0.095,0.157,0.227,0.3,0.375,0.449,0.52,0.587,0.65,0.707,0.759,0.806,0.847,0.883,0.914,0.941,0.963,0.982,0.997,1.008,1.017,1.023,1.027,1.029,1.029,1.028,1.024,1.018,1.012,1.007,1.003,1)";

// Corners where the slab has broken, and where it still holds together.
const LOOSE = 22;
const JOINED = 5;
const GAP = 12;
const SEAM = 2;

/**
 * One slab of questions. Open a row and the slab comes apart around it, then
 * closes up again when the row shuts.
 */
export default function Accordion({
  items = ITEMS,
  value,
  defaultValue = items === ITEMS ? ["seats"] : [],
  onValueChange,
  multiple = false,
  className,
  ...props
}: AccordionProps) {
  const [own, setOwn] = useState(defaultValue);
  const open = value ?? own;
  const isOpen = (i: number) => i in items && open.includes(items[i].id);

  return (
    <div {...props} className={cn("w-full max-w-xl", className)}>
      <Base.Root
        hiddenUntilFound
        multiple={multiple}
        onValueChange={(next: string[]) => {
          setOwn(next);
          onValueChange?.(next);
        }}
        style={{ "--spring": SPRING } as CSSProperties}
        value={open}
      >
        {items.map((item, i) => {
          const breaksAbove = isOpen(i) || isOpen(i - 1);
          const breaksBelow = isOpen(i) || isOpen(i + 1);
          const top = i === 0 || breaksAbove ? LOOSE : JOINED;
          const bottom = i === items.length - 1 || breaksBelow ? LOOSE : JOINED;
          const gap = breaksAbove ? GAP : SEAM;
          return (
            <Base.Item
              className={cn(
                "group relative bg-white dark:bg-neutral-900",
                "shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_2px_rgb(0_0_0/0.04)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.07)]",
                "transition-[margin,border-radius,box-shadow] duration-500 ease-(--spring) motion-reduce:transition-none",
                "data-[open]:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_4px_rgb(0_0_0/0.04),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:data-[open]:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]"
              )}
              key={item.id}
              style={{
                marginTop: i === 0 ? 0 : gap,
                borderRadius: `${top}px ${top}px ${bottom}px ${bottom}px`,
              }}
              value={item.id}
            >
              <Base.Header className="m-0">
                <Base.Trigger className="flex w-full cursor-pointer items-center gap-4 rounded-[inherit] py-4 pr-4 pl-6 text-left font-medium text-[15px] text-neutral-900 leading-6 outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-inset sm:text-base dark:text-neutral-100 dark:focus-visible:ring-neutral-100">
                  <span className="min-w-0 flex-1 text-pretty">
                    {item.question}
                  </span>
                  <span
                    aria-hidden="true"
                    className="relative grid size-8 shrink-0 place-items-center rounded-full bg-neutral-100 text-neutral-600 transition-colors duration-200 group-hover:bg-neutral-200/80 group-data-[open]:bg-neutral-900 group-data-[open]:text-white dark:bg-neutral-800 dark:text-neutral-300 dark:group-data-[open]:bg-white dark:group-data-[open]:text-neutral-900 dark:group-hover:bg-neutral-700"
                  >
                    <span className="absolute h-[1.5px] w-3 rounded-full bg-current transition-[rotate] duration-500 ease-(--spring) group-data-[open]:rotate-180 motion-reduce:transition-none" />
                    <span className="absolute h-[1.5px] w-3 rotate-90 rounded-full bg-current transition-[rotate] duration-500 ease-(--spring) group-data-[open]:rotate-180 motion-reduce:transition-none" />
                  </span>
                </Base.Trigger>
              </Base.Header>
              <Base.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-500 ease-(--spring) data-[ending-style]:h-0 data-[starting-style]:h-0 motion-reduce:transition-none">
                <div className="text-pretty pr-16 pb-6 pl-6 text-[15px] text-neutral-600 leading-7 transition-[opacity,translate] duration-300 motion-reduce:transition-none dark:text-neutral-400 [[data-ending-style]_&]:opacity-0 [[data-starting-style]_&]:translate-y-2 [[data-starting-style]_&]:opacity-0">
                  {item.answer}
                </div>
              </Base.Panel>
            </Base.Item>
          );
        })}
      </Base.Root>
    </div>
  );
}
