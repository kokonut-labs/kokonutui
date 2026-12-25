"use client";

import { Select } from "@base-ui/react/select";
import { CalendarDays, Check, ChevronDown } from "lucide-react";
import { type ComponentProps, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export interface Period {
  value: string;
  label: string;
  /** First day, given today. Both are UTC midnights. */
  from: (today: Date) => Date;
}

interface SelectPeriodProps
  extends Omit<ComponentProps<"div">, "children" | "defaultValue"> {
  label?: string;
  periods?: Period[];
  /** YYYY-MM-DD. Set it, so the server and the browser agree on the day. */
  today?: string;
  /** One number a week for the last 52 weeks, oldest first. */
  weeks?: number[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, range: { from: Date; to: Date }) => void;
}

const DAY = 86_400_000;
const back = (days: number) => (today: Date) =>
  new Date(today.getTime() - days * DAY);

const PERIODS: Period[] = [
  { value: "7d", label: "Last 7 days", from: back(6) },
  { value: "30d", label: "Last 30 days", from: back(29) },
  {
    value: "qtd",
    label: "This quarter",
    from: (t) =>
      new Date(
        Date.UTC(t.getUTCFullYear(), Math.floor(t.getUTCMonth() / 3) * 3, 1)
      ),
  },
  { value: "6m", label: "Last 6 months", from: back(181) },
  { value: "12m", label: "Last 12 months", from: back(363) },
];

const WEEKS = [
  22, 25, 21, 28, 31, 27, 24, 30, 35, 33, 38, 36, 32, 41, 44, 40, 37, 45, 42,
  48, 52, 47, 44, 40, 38, 36, 41, 39, 35, 33, 37, 43, 49, 46, 53, 58, 55, 51,
  57, 62, 60, 56, 64, 69, 65, 71, 78, 88, 96, 84, 90, 81,
];

const day = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/**
 * A strip of the past year sits on top of the list. Moving through the rows
 * stretches the lit part, so you see how far back each choice reaches.
 */
export default function SelectPeriod({
  label = "Period",
  periods = PERIODS,
  today = "2026-12-25",
  weeks = WEEKS,
  value: controlled,
  defaultValue = "30d",
  onValueChange,
  className,
  ...props
}: SelectPeriodProps) {
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const [peek, setPeek] = useState<string | undefined>();
  const to = useMemo(() => new Date(`${today}T00:00:00Z`), [today]);
  const max = Math.max(...weeks);

  const find = (v: string) => periods.find((p) => p.value === v) ?? periods[0];
  const range = (period: Period) =>
    `${day.format(period.from(to))} – ${day.format(to)}`;
  const picked = find(value);
  const shown = find(peek ?? value);
  const lit = Math.min(
    weeks.length,
    Math.max(
      1,
      Math.round((to.getTime() - shown.from(to).getTime()) / (7 * DAY))
    )
  );

  return (
    <div {...props} className={cn("w-full max-w-[320px]", className)}>
      <Select.Root
        items={periods}
        modal={false}
        onItemHighlighted={(next) => next && setPeek(next)}
        onOpenChange={(open) => !open && setPeek(undefined)}
        onValueChange={(next) => {
          if (next) {
            setInner(next);
            onValueChange?.(next, { from: find(next).from(to), to });
          }
        }}
        value={value}
      >
        <Select.Trigger
          aria-label={`${label}: ${picked.label}`}
          className="flex h-11 w-full select-none items-center gap-2.5 rounded-xl bg-white px-3.5 text-[14px] outline-none ring-1 ring-black/[0.12] transition-shadow duration-150 hover:ring-black/20 focus-visible:ring-2 focus-visible:ring-zinc-900 data-popup-open:ring-black/25 dark:bg-zinc-900 dark:ring-white/[0.14] dark:data-popup-open:ring-white/30 dark:focus-visible:ring-zinc-100 dark:hover:ring-white/25"
        >
          <CalendarDays aria-hidden="true" className="size-4 text-zinc-400" />
          <span className="font-medium text-zinc-900 dark:text-zinc-50">
            {picked.label}
          </span>
          <span className="ml-auto text-[13px] text-zinc-500 tabular-nums dark:text-zinc-400">
            {range(picked)}
          </span>
          <ChevronDown aria-hidden="true" className="size-4 text-zinc-400" />
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner
            alignItemWithTrigger={false}
            className="z-50 outline-none"
            sideOffset={8}
          >
            <Select.Popup className="w-(--anchor-width) origin-(--transform-origin) rounded-[20px] bg-white shadow-[0_16px_40px_-8px_rgb(0_0_0/0.18),0_2px_6px_rgb(0_0_0/0.05)] outline-none ring-1 ring-black/[0.08] transition-[opacity,scale] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.98] data-starting-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:opacity-0 data-ending-style:duration-100 dark:bg-zinc-900 dark:shadow-[0_16px_40px_-8px_rgb(0_0_0/0.7)] dark:ring-white/[0.12]">
              <div aria-hidden="true" className="px-4 pt-4 pb-3">
                <div className="flex h-14 items-end gap-[2px]">
                  {weeks.map((week, i) => {
                    const fromNow = weeks.length - 1 - i;
                    const on = fromNow < lit;
                    return (
                      <span
                        className={cn(
                          "flex-1 rounded-[1.5px] transition-colors duration-200 ease-out",
                          on
                            ? "bg-orange-500"
                            : "bg-zinc-200 dark:bg-white/[0.12]"
                        )}
                        // biome-ignore lint/suspicious/noArrayIndexKey: weeks never reorder
                        key={i}
                        style={{
                          height: `${(week / max) * 100}%`,
                          transitionDelay: `${fromNow * 4}ms`,
                        }}
                      />
                    );
                  })}
                </div>
                <div className="mt-2 flex justify-between text-[12px] text-zinc-500 tabular-nums dark:text-zinc-400">
                  <span>{day.format(shown.from(to))}</span>
                  <span>Today</span>
                </div>
              </div>
              <Select.List className="border-black/[0.06] border-t p-1.5 dark:border-white/[0.08]">
                {periods.map((period) => (
                  <Select.Item
                    className="flex h-10 cursor-default select-none items-center gap-2 rounded-[14px] px-2.5 text-[14px] text-zinc-700 outline-none data-highlighted:bg-zinc-100 data-highlighted:text-zinc-900 dark:text-zinc-300 dark:data-highlighted:bg-white/[0.08] dark:data-highlighted:text-zinc-50"
                    key={period.value}
                    label={period.label}
                    value={period.value}
                  >
                    <Select.ItemText>{period.label}</Select.ItemText>
                    <Select.ItemIndicator className="ml-auto">
                      <Check
                        aria-hidden="true"
                        className="size-4 text-orange-600 dark:text-orange-400"
                        strokeWidth={2.25}
                      />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
